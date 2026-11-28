import type {
	Element,
	ElementContent,
	Properties,
	Root,
	RootContent,
} from "hast";

const ALLOWED_TAGS = new Set([
	"a",
	"abbr",
	"b",
	"blockquote",
	"br",
	"cite",
	"code",
	"dd",
	"del",
	"details",
	"div",
	"dl",
	"dt",
	"em",
	"figcaption",
	"figure",
	"h1",
	"h2",
	"h3",
	"h4",
	"h5",
	"h6",
	"hr",
	"i",
	"img",
	"kbd",
	"li",
	"mark",
	"ol",
	"p",
	"pre",
	"q",
	"rp",
	"rt",
	"ruby",
	"s",
	"samp",
	"small",
	"span",
	"strong",
	"sub",
	"summary",
	"sup",
	"table",
	"tbody",
	"td",
	"tfoot",
	"th",
	"thead",
	"tr",
	"u",
	"ul",
]);

class Unsupported extends Error {}

const URL_ATTRIBUTES = new Set(["href", "src", "cite"]);

type JsxAttribute = { type: string; name?: string; value?: unknown };
type MdxJsx = {
	type: "mdxJsxFlowElement" | "mdxJsxTextElement";
	name: string | null;
	attributes: JsxAttribute[];
	children: RootContent[];
};
type MdxExpression = {
	type: "mdxFlowExpression" | "mdxTextExpression";
	value: string;
	data?: { estree?: EsProgram };
};

type EsProgram = { body: { type: string; expression?: EsNode }[] };
type EsNode = {
	type: string;
	value?: unknown;
	raw?: string;
	name?: EsNode | string;
	openingElement?: { name: EsNode; attributes: EsNode[] };
	children?: EsNode[];
	expression?: EsNode;
};

const placeholder = (inline: boolean, source: string): Element => ({
	type: "element",
	tagName: inline ? "span" : "div",
	properties: {
		className: ["mdx-unsupported"],
		title: source.slice(0, 200),
	},
	children: [{ type: "text", value: "本番プレビューでは表示できない式" }],
});

function toProperties(attributes: [string, unknown][]): Properties | null {
	const properties: Properties = {};
	for (const [rawName, value] of attributes) {
		if (value !== null && typeof value !== "string") return null;
		const name = rawName === "class" ? "className" : rawName;
		if (/^on/i.test(name) || name === "style") continue;
		if (
			URL_ATTRIBUTES.has(name) &&
			typeof value === "string" &&
			!/^(https?:|mailto:|#|\.?\/|[^:]*$)/i.test(value)
		)
			continue;
		properties[name] = value === null ? true : value;
	}
	return properties;
}

function jsxText(value: string): string {
	return value
		.split(/\r?\n/)
		.map((line, i, lines) =>
			i === 0
				? line.trimEnd()
				: i === lines.length - 1
					? line.trimStart()
					: line.trim(),
		)
		.filter((line, i, lines) => line !== "" || (lines.length === 1 && i === 0))
		.join(" ");
}

function fromEstree(node: EsNode): ElementContent | null {
	if (node.type === "JSXText") {
		const value = jsxText(String(node.value ?? ""));
		return value ? { type: "text", value } : null;
	}
	if (node.type !== "JSXElement" || !node.openingElement)
		throw new Unsupported();
	const tagName =
		node.openingElement.name.type === "JSXIdentifier"
			? String(node.openingElement.name.name)
			: "";
	if (!ALLOWED_TAGS.has(tagName)) throw new Unsupported();
	const attributes = node.openingElement.attributes.map(
		(attribute): [string, unknown] => {
			if (
				attribute.type !== "JSXAttribute" ||
				typeof attribute.name !== "object"
			)
				throw new Unsupported();
			const value = attribute.value as EsNode | null | undefined;
			return [
				String(attribute.name.name),
				value == null
					? null
					: value.type === "Literal"
						? value.value
						: undefined,
			];
		},
	);
	const properties = toProperties(attributes);
	if (!properties) throw new Unsupported();
	const children: ElementContent[] = [];
	for (const child of node.children ?? []) {
		const converted = fromEstree(child);
		if (converted) children.push(converted);
	}
	return { type: "element", tagName, properties, children };
}

function convert(node: RootContent | Root): void {
	if (!("children" in node)) return;
	const children = node.children as RootContent[];
	for (let i = 0; i < children.length; i++) {
		const child = children[i] as
			| RootContent
			| MdxJsx
			| MdxExpression
			| { type: "mdxjsEsm"; value: string };
		switch (child.type) {
			case "mdxJsxFlowElement":
			case "mdxJsxTextElement": {
				const inline = child.type === "mdxJsxTextElement";
				const tagName = child.name ?? "";
				const attributes = child.attributes.map((a): [string, unknown] =>
					a.type === "mdxJsxAttribute"
						? [String(a.name), a.value ?? null]
						: ["", undefined],
				);
				const properties = ALLOWED_TAGS.has(tagName)
					? toProperties(attributes)
					: null;
				if (!properties) {
					children[i] = placeholder(inline, `JSX: ${tagName}`);
					break;
				}
				const element: Element = {
					type: "element",
					tagName,
					properties,
					children: child.children as ElementContent[],
				};
				children[i] = element;
				convert(element);
				break;
			}
			case "mdxFlowExpression":
			case "mdxTextExpression": {
				const inline = child.type === "mdxTextExpression";
				const statements = child.data?.estree?.body ?? [];
				const expression =
					statements.length === 1
						? (statements[0] as { expression?: EsNode }).expression
						: undefined;
				try {
					if (!expression) throw new Unsupported();
					children[i] = fromEstree(expression) as RootContent;
				} catch (error) {
					if (!(error instanceof Unsupported)) throw error;
					if (statements.length === 0) {
						children.splice(i--, 1);
						break;
					}
					children[i] = placeholder(inline, `{${child.value}}`);
				}
				break;
			}
			case "mdxjsEsm":
				children[i] = placeholder(false, child.value);
				break;
			default:
				convert(child as RootContent);
		}
	}
}

export const rehypeMdxStatic = () => (tree: Root) => convert(tree);

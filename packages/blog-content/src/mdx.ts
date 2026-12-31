import rehypeMdxToc from "rehype-mdx-toc";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkBreaks from "remark-breaks";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import remarkRehype from "remark-rehype";
import type { PluggableList } from "unified";

export const CODE_THEME = "dark-plus";

type RehypeNode = {
	type: string;
	tagName?: string;
	name?: string;
	properties?: Record<string, unknown>;
	attributes?: Array<{ type: string; name?: string; value?: unknown }>;
	children?: RehypeNode[];
};

export const rehypeArticleLinks = () => (tree: RehypeNode) => {
	const addTargetToLinks = (node: RehypeNode) => {
		if (
			node.type === "element" &&
			node.tagName === "a" &&
			!(
				typeof node.properties?.href === "string" &&
				node.properties.href.startsWith("#")
			)
		) {
			node.properties = {
				...node.properties,
				target: "_blank",
				rel: ["noopener", "noreferrer"],
			};
		}
		if (
			(node.type === "mdxJsxTextElement" ||
				node.type === "mdxJsxFlowElement") &&
			node.name === "a"
		) {
			const attributes = node.attributes ?? [];
			const href = attributes.find(
				(attribute) =>
					attribute.type === "mdxJsxAttribute" && attribute.name === "href",
			);
			if (typeof href?.value === "string" && href.value.startsWith("#")) {
				node.children?.forEach(addTargetToLinks);
				return;
			}
			for (const [name, value] of [
				["target", "_blank"],
				["rel", "noopener noreferrer"],
			] as const) {
				const existing = attributes.find(
					(attribute) =>
						attribute.type === "mdxJsxAttribute" && attribute.name === name,
				);
				if (existing) existing.value = value;
				else attributes.push({ type: "mdxJsxAttribute", name, value });
			}
			node.attributes = attributes;
		}
		node.children?.forEach(addTargetToLinks);
	};

	addTargetToLinks(tree);
};

export const rehypeMermaid = () => (tree: RehypeNode) => {
	const visit = (node: RehypeNode) => {
		const children = node.children;
		children?.forEach((child, i) => {
			const code = child.children?.[0];
			const classes = code?.properties?.className;
			if (
				child.type === "element" &&
				child.tagName === "pre" &&
				child.children?.length === 1 &&
				code?.tagName === "code" &&
				Array.isArray(classes) &&
				classes.includes("language-mermaid")
			) {
				children[i] = {
					type: "element",
					tagName: "pre",
					properties: { className: ["mermaid"] },
					children: [
						{
							type: "text",
							value: (code.children ?? [])
								.map((text) => String(text.value ?? ""))
								.join(""),
						},
					],
				};
			} else visit(child);
		});
	};
	visit(tree);
};

export const remarkPlugins: PluggableList = [
	remarkFrontmatter,
	remarkMdxFrontmatter,
	remarkBreaks,
	remarkRehype,
	remarkGfm,
];

export const rehypePlugins: PluggableList = [
	rehypeSlug,
	[rehypeMdxToc, { name: "headings", skipDepth: [1] }],
	rehypeArticleLinks,
	rehypeStringify,
	rehypeMermaid,
	[rehypePrettyCode, { theme: CODE_THEME }],
];

import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";

type Node = { type: string; value?: string; children?: Node[] };

const withMdx = unified()
	.use(remarkParse)
	.use(remarkMdx)
	.use(remarkFrontmatter)
	.use(remarkGfm);
const withoutMdx = unified()
	.use(remarkParse)
	.use(remarkFrontmatter)
	.use(remarkGfm);

const SKIPPED = new Set([
	"yaml",
	"definition",
	"image",
	"imageReference",
	"mdxFlowExpression",
	"mdxTextExpression",
	"mdxjsEsm",
	"footnoteReference",
	"html",
	"break",
	"thematicBreak",
]);
const LITERAL = new Set(["text", "code", "inlineCode"]);

const collect = (node: Node): string => {
	if (SKIPPED.has(node.type)) return "";
	if (LITERAL.has(node.type)) return node.value ?? "";
	return (node.children ?? []).map(collect).join("");
};

const parse = (source: string): Node => {
	try {
		return withMdx.parse(source) as Node;
	} catch {
		return withoutMdx.parse(source) as Node;
	}
};

const segmenter = new Intl.Segmenter("ja", { granularity: "grapheme" });

export function countChars(source: string): number {
	const text = collect(parse(source)).replace(/\s/gu, "");
	let count = 0;
	for (const _ of segmenter.segment(text)) count++;
	return count;
}

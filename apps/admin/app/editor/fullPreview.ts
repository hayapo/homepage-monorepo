import {
	CODE_THEME,
	rehypeArticleLinks,
	rehypeMermaid,
} from "@repo/blog-content/mdx";
import type { Element, Root } from "hast";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkBreaks from "remark-breaks";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { bundledLanguages, createHighlighter, type Highlighter } from "shiki";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { unified } from "unified";
import { rehypeMdxStatic } from "./rehypeMdxStatic";

export type PreviewHeading = { depth: number; id: string; text: string };

let highlighter: Promise<Highlighter> | undefined;

function codeLanguages(source: string): string[] {
	const langs = new Set<string>();
	for (const match of source.matchAll(/^\s*(?:`{3,}|~{3,})\s*([\w+#-]+)/gm))
		if (match[1] in bundledLanguages) langs.add(match[1]);
	return [...langs];
}

const rehypeLocalImages =
	(images: Map<string, string>) => () => (tree: Root) => {
		const visit = (node: Root | Element) => {
			for (const child of node.children)
				if (child.type === "element") {
					const src = child.properties.src;
					if (
						child.tagName === "img" &&
						typeof src === "string" &&
						src.startsWith("./")
					)
						child.properties.src = images.get(src.slice(2)) ?? "";
					visit(child);
				}
		};
		visit(tree);
	};

const collectHeadings = (out: PreviewHeading[]) => () => (tree: Root) => {
	const visit = (node: Root | Element) => {
		for (const child of node.children)
			if (child.type === "element") {
				const depth = /^h([2-6])$/.exec(child.tagName)?.[1];
				const id = child.properties.id;
				if (depth && typeof id === "string" && id !== "footnote-label")
					out.push({ depth: Number(depth), id, text: textOf(child) });
				else visit(child);
			}
	};
	visit(tree);
};

function textOf(node: Element): string {
	return node.children
		.map((child) =>
			child.type === "text"
				? child.value
				: child.type === "element"
					? textOf(child)
					: "",
		)
		.join("");
}

export async function renderBody(
	source: string,
	images: Map<string, string>,
): Promise<{ html: string; headings: PreviewHeading[] }> {
	const langs = codeLanguages(source);
	highlighter ??= createHighlighter({
		themes: [CODE_THEME],
		langs: [],
		engine: createJavaScriptRegexEngine({ forgiving: true }),
	});
	const shiki = await highlighter;
	await Promise.all(
		langs
			.filter((lang) => !shiki.getLoadedLanguages().includes(lang))
			.map((lang) => shiki.loadLanguage(lang as never)),
	);
	const headings: PreviewHeading[] = [];
	const file = await unified()
		.use(remarkParse)
		.use(remarkMdx)
		.use(remarkFrontmatter)
		.use(remarkGfm)
		.use(remarkBreaks)
		.use(remarkRehype, {
			passThrough: [
				"mdxJsxFlowElement",
				"mdxJsxTextElement",
				"mdxFlowExpression",
				"mdxTextExpression",
				"mdxjsEsm",
			],
		})
		.use(rehypeMdxStatic)
		.use(rehypeSlug)
		.use(rehypeArticleLinks)
		.use(rehypeLocalImages(images))
		.use(collectHeadings(headings))
		.use(rehypeMermaid)
		.use(rehypePrettyCode, {
			theme: CODE_THEME,
			getHighlighter: async () => shiki,
		})
		.use(rehypeStringify)
		.process(source);
	return { html: String(file), headings };
}

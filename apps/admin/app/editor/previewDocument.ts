import { Article } from "@repo/blog-content/Article";
import { isCategory } from "@repo/blog-content/category";
import { renderMermaid } from "@repo/blog-content/mermaid";
import { renderToString } from "hono/jsx/dom/server";
import { getField } from "../lib/frontmatter";
import { type PreviewHeading, renderBody } from "./fullPreview";
import { blobToDataUrl } from "./images";

const BODY = "@@ARTICLE_BODY@@";
const TOC = "@@ARTICLE_TOC@@";

const escapeHtml = (text: string) =>
	text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function toc(headings: PreviewHeading[]): string {
	if (headings.length === 0) return "";
	const min = Math.min(...headings.map((h) => h.depth));
	const items = headings
		.map(
			(h) =>
				`<li style="padding-left:${(h.depth - min) * 1}rem"><a class="hover:text-hover" href="#${escapeHtml(h.id)}">${escapeHtml(h.text)}</a></li>`,
		)
		.join("");
	return `<aside id="entry-toc" aria-label="content-tree" class="flex flex-col gap-2 p-4 border-2 border-green-4"><span>CONTENT TREE</span><ul class="space-y-1 text-sm">${items}</ul></aside>`;
}

async function renderMermaidBlocks(html: string, dark: boolean) {
	if (!html.includes('class="mermaid"')) return html;
	const doc = new DOMParser().parseFromString(html, "text/html");
	const mermaid = await renderMermaid(dark);
	let id = 0;
	for (const pre of doc.querySelectorAll("pre.mermaid")) {
		try {
			const { svg } = await mermaid.render(
				`mermaid-${id++}`,
				pre.textContent ?? "",
			);
			const figure = doc.createElement("div");
			figure.innerHTML = svg;
			pre.replaceWith(figure);
		} catch (error) {
			const message = doc.createElement("p");
			message.setAttribute("role", "alert");
			message.textContent = `Mermaid: ${error instanceof Error ? error.message : String(error)}`;
			pre.after(message);
		}
	}
	return doc.body.innerHTML;
}

export async function previewDocument(options: {
	source: string;
	images: Map<string, Blob>;
	css: string;
	dates: { publishedAt: string; updatedAt?: string };
	dark: boolean;
}): Promise<string> {
	const dataUrls = new Map(
		await Promise.all(
			[...options.images].map(
				async ([name, blob]) =>
					[name, await blobToDataUrl(blob)] as [string, string],
			),
		),
	);
	const body = await renderBody(options.source, dataUrls);
	const { headings } = body;
	const html = await renderMermaidBlocks(body.html, options.dark);
	const category = getField(options.source, "category");
	const article = renderToString(
		Article({
			id: "preview",
			title: getField(options.source, "title") ?? "",
			description: getField(options.source, "description"),
			category: isCategory(category) ? category : "tech",
			categoryHref: "#",
			publishedAt: options.dates.publishedAt,
			updatedAt: options.dates.updatedAt,
			toc: TOC,
			children: BODY,
		}),
	);
	const page = article
		.replace(TOC, () => toc(headings))
		.replace(BODY, () => html);
	return `<!doctype html><html lang="ja"${options.dark ? ' class="dark"' : ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${options.css.replace(/<\/style/gi, "<\\/style")}</style></head><body class="bg-background text-primary font-mono"><main class="min-w-0">${page}</main></body></html>`;
}

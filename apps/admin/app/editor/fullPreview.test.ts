import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderBody } from "./fullPreview";

const fm = '---\ntitle: "t"\ncategory: "tech"\n---\n\n';

describe("full preview", () => {
	it("renders string-only JSX expressions as HTML", async () => {
		const { html } = await renderBody(
			`${fm}see {<a href="https://go.dev" title="Go">Go</a>} now\n`,
			new Map(),
		);
		expect(html).toContain(
			'<a href="https://go.dev" title="Go" target="_blank" rel="noopener noreferrer">Go</a>',
		);
	});

	it("never outputs script, handlers or javascript: URLs", async () => {
		const { html } = await renderBody(
			`${fm}<a onClick="alert(1)" href="javascript:alert(1)">x</a> {alert(1)} <script>alert(1)</script>\n\nexport const a = 1\n\n<img src="x" onerror="alert(1)" />\n`,
			new Map(),
		);
		expect(html).not.toMatch(/<script\b|\son\w+=|javascript:/i);
		expect(html.match(/本番プレビューでは表示できない式/g)).toHaveLength(3);
		expect(html).toContain("本番プレビューでは表示できない式");
	});

	it("renders footnotes like the blog and highlights code with the blog's theme", async () => {
		const { html } = await renderBody(
			`${fm}text[^1]\n\n[^1]: note\n\n\`\`\`ts\nconst a = 1;\n\`\`\`\n`,
			new Map(),
		);
		expect(html).toContain(
			'<section data-footnotes class="footnotes"><h2 class="sr-only" id="footnote-label">Footnotes</h2>',
		);
		expect(html).toContain("data-rehype-pretty-code-figure");
		expect(html).toContain("color:#569CD6");
	});

	it("swaps local images for the given data URLs and collects headings", async () => {
		const { html, headings } = await renderBody(
			`${fm}# Title\n\n## Part one\n\n![alt](./pic.webp)\n`,
			new Map([["pic.webp", "data:image/webp;base64,AAAA"]]),
		);
		expect(html).toContain('src="data:image/webp;base64,AAAA"');
		expect(headings).toEqual([{ depth: 2, id: "part-one", text: "Part one" }]);
	});

	it("renders every existing blog entry without errors", async () => {
		const dir = new URL("../../../blog/app/entries/", import.meta.url);
		for (const slug of [
			"about-me",
			"auto-generate-og-image",
			"blog-renewal-to-astro",
			"install-with-go-latest-version",
			"astro-table-of-contents",
		]) {
			const source = readFileSync(new URL(`${slug}/index.mdx`, dir), "utf8");
			const { html } = await renderBody(source, new Map());
			expect(html.length, slug).toBeGreaterThan(100);
			const builtPath = new URL(
				`../../../blog/dist/public/blog/entries/${slug}/index.html`,
				import.meta.url,
			);
			if (!existsSync(builtPath)) continue;
			const built = readFileSync(builtPath, "utf8");
			const count = (s: string) => s.match(/data-footnote-ref/g)?.length ?? 0;
			expect(count(html), slug).toBe(count(built));
		}
	}, 30_000);

	it("renders the JSX link of an existing entry the way the blog does", async () => {
		const source = readFileSync(
			new URL(
				"../../../blog/app/entries/install-with-go-latest-version/index.mdx",
				import.meta.url,
			),
			"utf8",
		);
		const { html } = await renderBody(source, new Map());
		expect(html).toContain(
			'href="https://go.dev/doc/install" title="Go の公式インストールページ"',
		);
	});
});

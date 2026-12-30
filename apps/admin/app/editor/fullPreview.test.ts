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

	it("turns mermaid code blocks into diagram sources instead of highlighting them", async () => {
		const { html } = await renderBody(
			`${fm}\`\`\`mermaid\ngraph TD\n  A --> B\n\`\`\`\n`,
			new Map(),
		);
		expect(html).toContain('<pre class="mermaid">graph TD\n  A --> B\n</pre>');
		expect(html).not.toContain("data-rehype-pretty-code-figure");
	});
});

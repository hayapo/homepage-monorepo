// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";

vi.mock("@repo/blog-content/mermaid", () => ({
	renderMermaid: async () => ({
		render: async (id: string, text: string) => {
			if (text.includes("broken")) throw new Error("Syntax error in text");
			return { svg: `<svg data-diagram="${id}"></svg>` };
		},
	}),
}));

const { previewDocument } = await import("./previewDocument");

const fm = '---\ntitle: "t"\ncategory: "tech"\n---\n\n';
const render = (body: string) =>
	previewDocument({
		source: fm + body,
		images: new Map(),
		css: "",
		dates: { publishedAt: "2026-01-01" },
		dark: false,
	});

describe("preview document mermaid", () => {
	it("replaces mermaid blocks with the rendered diagram", async () => {
		const html = await render("```mermaid\ngraph TD\n  A --> B\n```\n");
		expect(html).toContain("<svg data-diagram=");
		expect(html).not.toContain('class="mermaid"');
	});

	it("keeps the source and shows the error for a broken block only", async () => {
		const html = await render(
			"```mermaid\ngraph TD\n  broken -->\n```\n\n```mermaid\ngraph TD\n  A --> B\n```\n",
		);
		expect(html).toContain("Syntax error in text");
		expect(html).toMatch(/<pre class="mermaid">graph TD\s+broken/);
		expect(html).toContain("<svg data-diagram=");
	});
});

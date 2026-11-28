import { EditorSelection, EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { footnoteTable } from "./footnotes";
import { buildDecorations } from "./livePreview";
import { markdownSupport } from "./markdown";

const doc = [
	"---",
	'title: "x"',
	"---",
	"",
	"# Title",
	"",
	"## Section",
	"",
	'some **bold** and {<a href="https://e.com" title="t">e</a>}',
	"",
	"cursor **here**",
].join("\n");

function decorate(source: string, cursor: number) {
	const state = EditorState.create({
		doc: source,
		selection: EditorSelection.cursor(cursor),
		extensions: [markdownSupport(), footnoteTable],
	});
	const { decorations } = buildDecorations(
		state,
		[{ from: 0, to: source.length }],
		{
			resolveImage: () => null,
		},
	);
	const out: [number, number, string][] = [];
	decorations.between(0, source.length, (from, to, deco) => {
		const spec = deco.spec as { class?: string; widget?: unknown };
		out.push([from, to, spec.class ?? (spec.widget ? "widget" : "hide")]);
	});
	return { out, state };
}

describe("live preview decorations", () => {
	const cursorLine = doc.lastIndexOf("cursor");
	const { out, state } = decorate(doc, cursorLine + 3);
	const at = (text: string) => doc.indexOf(text);
	const on = (lineNumber: number) => {
		const line = state.doc.line(lineNumber);
		return out.filter(([from]) => from >= line.from && from <= line.to);
	};

	it("hides the h1 mark and its space on lines without the cursor", () => {
		expect(out).toContainEqual([at("# Title"), at("# Title") + 2, "hide"]);
	});

	it("keeps the h2 mark visible but smaller, as the blog prints it", () => {
		expect(out).toContainEqual([
			at("## Section"),
			at("## Section") + 3,
			"cm-lp-hmark",
		]);
	});

	it("hides emphasis marks away from the cursor and shows them on the cursor line", () => {
		const bold = at("**bold**");
		expect(out).toContainEqual([bold, bold + 2, "hide"]);
		expect(on(11).filter(([, , kind]) => kind === "hide")).toEqual([]);
		expect(on(11).map(([, , kind]) => kind)).toContain("cm-lp-strong");
	});

	it("leaves the frontmatter and MDX expressions as raw text", () => {
		for (const n of [1, 2, 3])
			expect(on(n).map(([, , kind]) => kind)).toEqual(["cm-lp-frontmatter"]);
		const jsx = at("{<a");
		expect(
			out.filter(([from, to]) => from >= jsx && to <= jsx + 50 && from < to),
		).toEqual([]);
	});

	it("turns referenced footnotes into numbers and lists them", () => {
		const source = "a[^x] b\n\n[^x]: note\n";
		const { out: notes } = decorate(source, source.length);
		expect(notes).toContainEqual([1, 5, "widget"]);
	});
});

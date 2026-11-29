import { EditorSelection, EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { insertFootnote, prefixLines, wrapSelection } from "./format";

const apply = (
	state: EditorState,
	spec: Parameters<EditorState["update"]>[0],
) => state.update(spec).state;

describe("wrapSelection", () => {
	it("wraps the selected text and keeps it selected", () => {
		const state = EditorState.create({
			doc: "a bold b",
			selection: EditorSelection.range(2, 6),
		});
		const next = apply(state, wrapSelection(state, "**", "**"));
		expect(next.doc.toString()).toBe("a **bold** b");
		expect(
			next.sliceDoc(next.selection.main.from, next.selection.main.to),
		).toBe("bold");
	});

	it("puts the cursor between the marks when nothing is selected", () => {
		const state = EditorState.create({
			doc: "ab",
			selection: EditorSelection.cursor(1),
		});
		const next = apply(state, wrapSelection(state, "[", "](url)"));
		expect(next.doc.toString()).toBe("a[](url)b");
		expect(next.selection.main.head).toBe(2);
	});
});

describe("prefixLines", () => {
	it("prefixes every line the selection touches once", () => {
		const state = EditorState.create({
			doc: "one\ntwo\nthree",
			selection: EditorSelection.range(1, 5),
		});
		const next = apply(state, prefixLines(state, "- "));
		expect(next.doc.toString()).toBe("- one\n- two\nthree");
	});
});

describe("prefixLines with numbers", () => {
	it("numbers the selected lines in order", () => {
		const state = EditorState.create({
			doc: "a\nb\nc",
			selection: EditorSelection.range(0, 5),
		});
		const next = apply(
			state,
			prefixLines(state, (i) => `${i + 1}. `),
		);
		expect(next.doc.toString()).toBe("1. a\n2. b\n3. c");
	});
});

describe("prefixLines with line text", () => {
	it("deepens headings one level per line", () => {
		const state = EditorState.create({
			doc: "a\n# b\n###### c",
			selection: EditorSelection.range(0, 14),
		});
		const deepen = (_: number, text: string) =>
			/^#{6} /.test(text) ? "" : /^#{1,5} /.test(text) ? "#" : "# ";
		const next = apply(state, prefixLines(state, deepen));
		expect(next.doc.toString()).toBe("# a\n## b\n###### c");
	});
});

describe("insertFootnote", () => {
	it("uses the next free number and moves the cursor to its definition", () => {
		const doc = "x[^1] y[^2] z\n\n[^1]: one\n[^2]: two";
		const state = EditorState.create({
			doc,
			selection: EditorSelection.cursor(doc.indexOf(" z")),
		});
		const next = apply(state, insertFootnote(state));
		expect(next.doc.toString()).toBe(
			"x[^1] y[^2][^3] z\n\n[^1]: one\n[^2]: two\n\n[^3]: ",
		);
		expect(next.selection.main.head).toBe(next.doc.length);
	});
});

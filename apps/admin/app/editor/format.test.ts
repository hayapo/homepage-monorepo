import { EditorSelection, EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { prefixLines, wrapSelection } from "./format";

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

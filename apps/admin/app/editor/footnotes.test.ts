import { ensureSyntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { computeFootnotes } from "./footnotes";
import { markdownSupport } from "./markdown";

const tableOf = (doc: string) => {
	const state = EditorState.create({ doc, extensions: [markdownSupport()] });
	const tree = ensureSyntaxTree(state, state.doc.length, 5000);
	if (!tree) throw new Error("parse timed out");
	return { state, tree, table: computeFootnotes(state, tree) };
};

describe("footnotes", () => {
	it("numbers by first reference, not by definition order", () => {
		const { table } = tableOf(
			"a[^b] then[^a] and[^b]\n\n[^a]: first def\n[^b]: second def\n",
		);
		expect([...table.numbers]).toEqual([
			["b", 1],
			["a", 2],
		]);
		expect(table.definitions.get("a")?.text).toBe("first def");
	});

	it("ignores footnote syntax inside code", () => {
		const { table } = tableOf("```\nx[^1]\n[^1]: no\n```\n\n`[^2]` text\n");
		expect(table.references).toEqual([]);
		expect(table.definitions.size).toBe(0);
	});

	it("skips references without a definition when numbering", () => {
		const { table } = tableOf("a[^missing] b[^ok]\n\n[^ok]: yes\n");
		expect([...table.numbers]).toEqual([["ok", 1]]);
		expect(table.references.map((r) => r.label)).toEqual(["missing", "ok"]);
	});

	it("recomputes a 100KB document with 100 footnotes quickly", () => {
		const paragraph = `${"lorem ipsum dolor sit amet ".repeat(37)}`;
		let doc = "";
		for (let i = 0; i < 100; i++) doc += `${paragraph}[^n${i}]\n\n`;
		for (let i = 0; i < 100; i++) doc += `[^n${i}]: note ${i}\n`;
		expect(doc.length).toBeGreaterThan(100_000);
		const { state, tree, table } = tableOf(doc);
		expect(table.numbers.size).toBe(100);
		const runs = 20;
		const start = performance.now();
		for (let i = 0; i < runs; i++) computeFootnotes(state, tree);
		const perRun = (performance.now() - start) / runs;
		expect(perRun).toBeLessThan(1);
		console.info(`footnote table recompute: ${perRun.toFixed(2)}ms per run`);
	});
});

import { syntaxTree } from "@codemirror/language";
import { type EditorState, StateField } from "@codemirror/state";
import type { Element, MarkdownConfig } from "@lezer/markdown";

const OPEN_BRACKET = 91;
const CARET = 94;
const CLOSE_BRACKET = 93;

export const Footnotes: MarkdownConfig = {
	defineNodes: [
		"FootnoteReference",
		"FootnoteLabel",
		{ name: "FootnoteDefinition", block: true },
		"FootnoteDefinitionMark",
	],
	parseInline: [
		{
			name: "FootnoteReference",
			before: "Link",
			parse(cx, next, pos) {
				if (next !== OPEN_BRACKET || cx.char(pos + 1) !== CARET) return -1;
				let end = pos + 2;
				for (; end < cx.end; end++) {
					const c = cx.char(end);
					if (c === CLOSE_BRACKET) break;
					if (c === 32 || c === 9 || c === 10 || c === OPEN_BRACKET) return -1;
				}
				if (end >= cx.end || end === pos + 2) return -1;
				return cx.addElement(
					cx.elt("FootnoteReference", pos, end + 1, [
						cx.elt("FootnoteLabel", pos + 2, end),
					]),
				);
			},
		},
	],
	parseBlock: [
		{
			name: "FootnoteDefinition",
			before: "LinkReference",
			parse(cx, line) {
				const match = /^\[\^([^\]\s[]+)\]:[ \t]?/.exec(
					line.text.slice(line.pos),
				);
				if (!match) return false;
				const start = cx.lineStart + line.pos;
				const markEnd = start + match[0].length;
				const end = cx.lineStart + line.text.length;
				const children: Element[] = [
					cx.elt("FootnoteDefinitionMark", start, markEnd, [
						cx.elt("FootnoteLabel", start + 2, start + 2 + match[1].length),
					]),
					...cx.parser.parseInline(
						line.text.slice(markEnd - cx.lineStart),
						markEnd,
					),
				];
				cx.addElement(cx.elt("FootnoteDefinition", start, end, children));
				cx.nextLine();
				return true;
			},
		},
	],
};

export type FootnoteTable = {
	numbers: Map<string, number>;
	definitions: Map<string, { text: string; from: number; to: number }>;
	references: { label: string; from: number; to: number }[];
};

const SKIP = new Set([
	"FencedCode",
	"CodeBlock",
	"InlineCode",
	"HTMLBlock",
	"CommentBlock",
]);

export function computeFootnotes(
	state: EditorState,
	tree = syntaxTree(state),
): FootnoteTable {
	const definitions: FootnoteTable["definitions"] = new Map();
	const references: FootnoteTable["references"] = [];
	tree.iterate({
		enter(node) {
			if (SKIP.has(node.name)) return false;
			if (node.name === "FootnoteReference") {
				references.push({
					label: state.sliceDoc(node.from + 2, node.to - 1),
					from: node.from,
					to: node.to,
				});
				return false;
			}
			if (node.name === "FootnoteDefinitionMark") {
				const mark = state.sliceDoc(node.from, node.to);
				const label = mark.slice(2, mark.indexOf("]"));
				const lineEnd = state.doc.lineAt(node.from).to;
				if (!definitions.has(label))
					definitions.set(label, {
						text: state.sliceDoc(node.to, lineEnd),
						from: node.from,
						to: lineEnd,
					});
				return false;
			}
			return undefined;
		},
	});
	const numbers = new Map<string, number>();
	for (const { label } of references)
		if (definitions.has(label) && !numbers.has(label))
			numbers.set(label, numbers.size + 1);
	return { numbers, definitions, references };
}

export const footnoteTable = StateField.define<FootnoteTable>({
	create: (state) => computeFootnotes(state),
	update(table, tr) {
		return tr.docChanged || syntaxTree(tr.state) !== syntaxTree(tr.startState)
			? computeFootnotes(tr.state)
			: table;
	},
});

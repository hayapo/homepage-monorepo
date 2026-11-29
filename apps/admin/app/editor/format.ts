import { EditorSelection, type EditorState } from "@codemirror/state";

export const wrapSelection = (
	state: EditorState,
	before: string,
	after: string,
) =>
	state.changeByRange((range) => ({
		changes: [
			{ from: range.from, insert: before },
			{ from: range.to, insert: after },
		],
		range: EditorSelection.range(
			range.from + before.length,
			range.to + before.length,
		),
	}));

export function prefixLines(
	state: EditorState,
	prefix: string | ((i: number, text: string) => string),
) {
	const lines = new Set<number>();
	for (const range of state.selection.ranges) {
		const last = state.doc.lineAt(range.to).number;
		for (let n = state.doc.lineAt(range.from).number; n <= last; n++)
			lines.add(n);
	}
	return {
		changes: [...lines].map((n, i) => ({
			from: state.doc.line(n).from,
			insert:
				typeof prefix === "string" ? prefix : prefix(i, state.doc.line(n).text),
		})),
	};
}

export function insertFootnote(state: EditorState) {
	const used = new Set(
		[...state.doc.toString().matchAll(/\[\^([^\]\s[]+)\]/g)].map((m) => m[1]),
	);
	let n = 1;
	while (used.has(String(n))) n++;
	const end = state.doc.length;
	const definition = `${/\n\s*$/.test(state.doc.toString()) || end === 0 ? "" : "\n"}\n[^${n}]: `;
	const reference = `[^${n}]`;
	const head = state.selection.main.head;
	return {
		changes: [
			{ from: head, insert: reference },
			{ from: end, insert: definition },
		],
		selection: EditorSelection.cursor(
			end + reference.length + definition.length,
		),
		scrollIntoView: true,
	};
}

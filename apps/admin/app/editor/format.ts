import { EditorSelection, type EditorState } from "@codemirror/state";

/** 各選択範囲を before と after で囲む。範囲が空なら記号だけを入れ、カーソルを間に置く */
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

/** 選択範囲にかかる各行の頭に prefix を足す */
export function prefixLines(state: EditorState, prefix: string) {
	const lines = new Set<number>();
	for (const range of state.selection.ranges) {
		const last = state.doc.lineAt(range.to).number;
		for (let n = state.doc.lineAt(range.from).number; n <= last; n++)
			lines.add(n);
	}
	return {
		changes: [...lines].map((n) => ({
			from: state.doc.line(n).from,
			insert: prefix,
		})),
	};
}

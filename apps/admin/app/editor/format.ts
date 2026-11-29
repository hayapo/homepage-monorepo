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

/** 選択範囲にかかる各行の頭に prefix を足す。関数なら行の順番（0 から）から作る */
export function prefixLines(
	state: EditorState,
	prefix: string | ((i: number) => string),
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
			insert: typeof prefix === "string" ? prefix : prefix(i),
		})),
	};
}

/** カーソルの位置に、まだ使っていない番号の脚注を入れ、末尾に定義を足してそこへカーソルを移す */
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

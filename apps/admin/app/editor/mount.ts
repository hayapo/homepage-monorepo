import {
	defaultKeymap,
	history,
	historyField,
	historyKeymap,
	indentLess,
	indentMore,
	indentWithTab,
} from "@codemirror/commands";
import { EditorState, type Extension } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { assist } from "./assist";
import { insertFootnote, prefixLines, wrapSelection } from "./format";
import { livePreview, refreshImages } from "./livePreview";
import { markdownSupport } from "./markdown";

export type EditorHandle = {
	doc(): string;
	head(): number;
	toJSON(): unknown;
	restore(json: unknown): void;
	insert(text: string, cursorOffset: number): void;
	wrap(before: string, after: string): void;
	prefix(prefix: string | ((i: number, text: string) => string)): void;
	indent(more: boolean): void;
	footnote(): void;
	refreshImages(): void;
	focus(): void;
	destroy(): void;
};

export function mountEditor(options: {
	parent: HTMLElement;
	stickyBar: HTMLElement;
	source: string;
	resolveImage: (name: string) => string | null;
	onChange: (handle: EditorHandle) => void;
	onSave: () => void;
	onTogglePreview: () => void;
	onImages: (files: File[]) => void;
}): EditorHandle {
	const imagesFrom = (list: FileList | undefined | null) =>
		[...(list ?? [])].filter((f) => f.type.startsWith("image/"));
	const extensions: Extension[] = [
		history(),
		keymap.of([
			{
				key: "Mod-s",
				run: () => {
					options.onSave();
					return true;
				},
				preventDefault: true,
			},
			{
				key: "Mod-Shift-p",
				run: () => {
					options.onTogglePreview();
					return true;
				},
				preventDefault: true,
			},
			indentWithTab,
			...defaultKeymap,
			...historyKeymap,
		]),
		markdownSupport(),
		livePreview({ resolveImage: options.resolveImage }),
		assist,
		EditorView.lineWrapping,
		EditorView.scrollMargins.of(() => ({
			top: options.stickyBar.offsetHeight,
		})),
		EditorView.theme({
			".cm-line": { padding: "0" },
			".cm-line.cm-lp-codeblock": { paddingInline: "0.5rem" },
		}),
		placeholder("ここに本文を書きます"),
		EditorView.domEventHandlers({
			paste(event) {
				const files = imagesFrom(event.clipboardData?.files);
				if (files.length === 0) return false;
				event.preventDefault();
				options.onImages(files);
				return true;
			},
			drop(event) {
				const files = imagesFrom(event.dataTransfer?.files);
				if (files.length === 0) return false;
				event.preventDefault();
				options.onImages(files);
				return true;
			},
		}),
		EditorView.updateListener.of((update) => {
			if (update.docChanged) options.onChange(handle);
		}),
	];
	const view = new EditorView({
		parent: options.parent,
		state: EditorState.create({ doc: options.source, extensions }),
	});
	const handle: EditorHandle = {
		doc: () => view.state.doc.toString(),
		head: () => view.state.selection.main.head,
		toJSON: () => view.state.toJSON({ history: historyField }),
		restore: (json) =>
			view.setState(
				EditorState.fromJSON(json, { extensions }, { history: historyField }),
			),
		insert(text, cursorOffset) {
			const pos = view.state.selection.main.head;
			view.dispatch({
				changes: { from: pos, insert: text },
				selection: { anchor: pos + cursorOffset },
				effects: refreshImages.of(null),
			});
		},
		wrap: (before, after) =>
			view.dispatch(wrapSelection(view.state, before, after)),
		prefix: (prefix) => view.dispatch(prefixLines(view.state, prefix)),
		indent: (more) => void (more ? indentMore : indentLess)(view),
		footnote: () => view.dispatch(insertFootnote(view.state)),
		refreshImages: () => view.dispatch({ effects: refreshImages.of(null) }),
		focus: () => view.focus(),
		destroy: () => view.destroy(),
	};
	return handle;
}

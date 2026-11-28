import { syntaxTree } from "@codemirror/language";
import {
	type EditorState,
	type Range,
	StateEffect,
	StateField,
} from "@codemirror/state";
import {
	Decoration,
	type DecorationSet,
	EditorView,
	hoverTooltip,
	ViewPlugin,
	type ViewUpdate,
	WidgetType,
} from "@codemirror/view";
import type { SyntaxNodeRef } from "@lezer/common";
import { type FootnoteTable, footnoteTable } from "./footnotes";
import { renderInline } from "./inline";

export type LivePreviewOptions = {
	resolveImage: (name: string) => string | null;
};

export const refreshImages = StateEffect.define<null>();

const hide = Decoration.replace({});
const line = (cls: string) => Decoration.line({ class: cls });
const mark = (cls: string) => Decoration.mark({ class: cls });

class ImageWidget extends WidgetType {
	constructor(
		readonly src: string | null,
		readonly alt: string,
		readonly name: string,
	) {
		super();
	}
	eq(other: ImageWidget) {
		return other.src === this.src && other.alt === this.alt;
	}
	toDOM() {
		if (!this.src) {
			const missing = document.createElement("span");
			missing.className = "cm-lp-img-missing";
			missing.textContent = `画像が見つかりません: ${this.name}`;
			return missing;
		}
		const img = document.createElement("img");
		img.className = "cm-lp-img";
		img.src = this.src;
		img.alt = this.alt;
		return img;
	}
}

class TextWidget extends WidgetType {
	constructor(
		readonly text: string,
		readonly cls: string,
		readonly title = "",
	) {
		super();
	}
	eq(other: TextWidget) {
		return (
			other.text === this.text &&
			other.cls === this.cls &&
			other.title === this.title
		);
	}
	toDOM() {
		const span = document.createElement(
			this.cls === "cm-lp-fnref" ? "sup" : "span",
		);
		span.className = this.cls;
		span.textContent = this.text;
		if (this.title) span.title = this.title;
		return span;
	}
}

class FootnoteSectionWidget extends WidgetType {
	constructor(readonly items: readonly [number, string][]) {
		super();
	}
	eq(other: FootnoteSectionWidget) {
		return (
			other.items.length === this.items.length &&
			other.items.every(
				([n, text], i) => this.items[i][0] === n && this.items[i][1] === text,
			)
		);
	}
	toDOM() {
		const section = document.createElement("section");
		section.className = "cm-lp-footnotes";
		const list = document.createElement("ol");
		for (const [, text] of this.items) {
			const item = document.createElement("li");
			item.appendChild(renderInline(text));
			item.appendChild(document.createTextNode(" ↩"));
			list.appendChild(item);
		}
		section.appendChild(list);
		return section;
	}
}

export function frontmatterLines(
	state: EditorState,
): { first: number; last: number } | null {
	const { doc } = state;
	if (doc.line(1).text !== "---") return null;
	for (let n = 2; n <= doc.lines; n++)
		if (doc.line(n).text === "---") return { first: 1, last: n };
	return null;
}

function cursorLines(state: EditorState): Set<number> {
	const lines = new Set<number>();
	for (const range of state.selection.ranges) {
		const first = state.doc.lineAt(range.from).number;
		const last = state.doc.lineAt(range.to).number;
		for (let n = first; n <= last; n++) lines.add(n);
	}
	return lines;
}

const BLOCK_SKIP = new Set([
	"HTMLBlock",
	"HTMLTag",
	"CommentBlock",
	"ProcessingInstructionBlock",
]);

export function buildDecorations(
	state: EditorState,
	ranges: readonly { from: number; to: number }[],
	options: LivePreviewOptions,
	footnotes: FootnoteTable = state.field(footnoteTable),
): { decorations: DecorationSet; atomic: DecorationSet } {
	const { doc } = state;
	const active = cursorLines(state);
	const isActive = (pos: number) => active.has(doc.lineAt(pos).number);
	const decorations: Range<Decoration>[] = [];
	const atomic: Range<Decoration>[] = [];
	const replace = (from: number, to: number, deco: Decoration = hide) => {
		if (from >= to && deco === hide) return;
		const range = deco.range(from, to);
		decorations.push(range);
		atomic.push(range);
	};
	const eachLine = (from: number, to: number, fn: (n: number) => void) => {
		for (let n = doc.lineAt(from).number; n <= doc.lineAt(to).number; n++)
			fn(n);
	};

	const fm = frontmatterLines(state);
	const fmEnd = fm ? doc.line(fm.last).to : -1;
	if (fm) {
		for (let n = fm.first; n <= fm.last; n++) {
			const l = doc.line(n);
			decorations.push(line("cm-lp-frontmatter").range(l.from));
			if (!active.has(n) && /^(publishedAt|updatedAt):/.test(l.text))
				decorations.push(
					Decoration.widget({
						widget: new TextWidget("公開時に自動で入ります", "cm-lp-hint"),
						side: 1,
					}).range(l.to),
				);
		}
	}

	const tree = syntaxTree(state);
	for (const { from, to } of ranges) {
		tree.iterate({
			from,
			to,
			enter(node: SyntaxNodeRef) {
				if (node.from <= fmEnd) return node.to <= fmEnd ? false : undefined;
				if (BLOCK_SKIP.has(node.name)) return false;
				const name = node.name;

				const heading = /^ATXHeading(\d)$/.exec(name);
				if (heading) {
					decorations.push(
						line(`cm-lp-h${heading[1]}`).range(doc.lineAt(node.from).from),
					);
					return undefined;
				}

				switch (name) {
					case "HeaderMark": {
						if (isActive(node.from)) return false;
						const level = node.node.parent?.name.slice(-1);
						const end =
							doc.sliceString(node.to, node.to + 1) === " "
								? node.to + 1
								: node.to;
						if (level === "1") replace(node.from, end);
						else decorations.push(mark("cm-lp-hmark").range(node.from, end));
						return false;
					}
					case "Emphasis":
						decorations.push(mark("cm-lp-em").range(node.from, node.to));
						return undefined;
					case "StrongEmphasis":
						decorations.push(mark("cm-lp-strong").range(node.from, node.to));
						return undefined;
					case "Strikethrough":
						decorations.push(mark("cm-lp-del").range(node.from, node.to));
						return undefined;
					case "InlineCode":
						decorations.push(mark("cm-lp-code").range(node.from, node.to));
						return undefined;
					case "EmphasisMark":
					case "StrikethroughMark":
						if (!isActive(node.from)) replace(node.from, node.to);
						return false;
					case "CodeMark":
						if (node.node.parent?.name === "InlineCode" && !isActive(node.from))
							replace(node.from, node.to);
						return false;
					case "Link": {
						const marks = node.node.getChildren("LinkMark");
						decorations.push(mark("cm-lp-link").range(node.from, node.to));
						if (!isActive(node.from) && marks.length >= 2) {
							replace(marks[0].from, marks[0].to);
							replace(marks[1].from, node.to);
						}
						return undefined;
					}
					case "Image": {
						if (isActive(node.from)) return false;
						const url = node.node.getChild("URL");
						const target = url ? doc.sliceString(url.from, url.to) : "";
						const altEnd =
							node.node.getChildren("LinkMark")[1]?.from ?? node.from + 2;
						const local = /^\.\/(.+)$/.exec(target);
						const src = local
							? options.resolveImage(local[1])
							: /^https:\/\//.test(target)
								? target
								: null;
						replace(
							node.from,
							node.to,
							Decoration.replace({
								widget: new ImageWidget(
									src,
									doc.sliceString(node.from + 2, altEnd),
									target,
								),
							}),
						);
						return false;
					}
					case "FencedCode": {
						const first = doc.lineAt(node.from);
						const last = doc.lineAt(node.to);
						eachLine(node.from, node.to, (n) => {
							const cls =
								n === first.number
									? " cm-lp-code-first"
									: n === last.number
										? " cm-lp-code-last"
										: "";
							decorations.push(
								line(`cm-lp-codeblock${cls}`).range(doc.line(n).from),
							);
						});
						if (!active.has(first.number)) {
							const info = node.node.getChild("CodeInfo");
							const lang = info ? doc.sliceString(info.from, info.to) : "";
							replace(
								first.from,
								first.to,
								Decoration.replace({
									widget: new TextWidget(lang, "cm-lp-codelang"),
								}),
							);
						}
						if (
							last.number !== first.number &&
							/^\s*(`{3,}|~{3,})\s*$/.test(last.text) &&
							!active.has(last.number)
						)
							replace(last.from, last.to);
						return false;
					}
					case "Blockquote":
						eachLine(node.from, node.to, (n) =>
							decorations.push(line("cm-lp-quote").range(doc.line(n).from)),
						);
						return undefined;
					case "QuoteMark": {
						if (isActive(node.from)) return false;
						const end =
							doc.sliceString(node.to, node.to + 1) === " "
								? node.to + 1
								: node.to;
						replace(node.from, end);
						return false;
					}
					case "ListMark": {
						const list = node.node.parent?.parent?.name;
						if (list === "BulletList" && !isActive(node.from))
							replace(
								node.from,
								node.to,
								Decoration.replace({
									widget: new TextWidget("•", "cm-lp-bullet"),
								}),
							);
						return false;
					}
					case "HorizontalRule":
						decorations.push(
							line("cm-lp-hr").range(doc.lineAt(node.from).from),
						);
						if (!isActive(node.from)) replace(node.from, node.to);
						return false;
					case "FootnoteReference": {
						const label = doc.sliceString(node.from + 2, node.to - 1);
						const number = footnotes.numbers.get(label);
						if (number !== undefined && !isActive(node.from))
							replace(
								node.from,
								node.to,
								Decoration.replace({
									widget: new TextWidget(
										String(number),
										"cm-lp-fnref",
										footnotes.definitions.get(label)?.text,
									),
								}),
							);
						return false;
					}
					case "FootnoteDefinition": {
						decorations.push(
							line("cm-lp-fndef").range(doc.lineAt(node.from).from),
						);
						const markNode = node.node.getChild("FootnoteDefinitionMark");
						if (markNode && !isActive(node.from)) {
							const text = doc.sliceString(markNode.from, markNode.to);
							const number = footnotes.numbers.get(
								text.slice(2, text.indexOf("]")),
							);
							replace(
								markNode.from,
								markNode.to,
								Decoration.replace({
									widget: new TextWidget(
										number ? `${number}.` : "–",
										"cm-lp-fnnum",
									),
								}),
							);
						}
						return undefined;
					}
					case "FootnoteDefinitionMark":
						return false;
					default:
						return undefined;
				}
			},
		});
	}
	return {
		decorations: Decoration.set(decorations, true),
		atomic: Decoration.set(atomic, true),
	};
}

const footnoteSection = StateField.define<DecorationSet>({
	create: (state) => sectionFor(state),
	update(value, tr) {
		return tr.state.field(footnoteTable) ===
			tr.startState.field(footnoteTable) && !tr.docChanged
			? value
			: sectionFor(tr.state);
	},
	provide: (field) => EditorView.decorations.from(field),
});

function sectionFor(state: EditorState): DecorationSet {
	const { numbers, definitions } = state.field(footnoteTable);
	if (numbers.size === 0) return Decoration.none;
	const items = [...numbers].map(
		([label, n]) => [n, definitions.get(label)?.text ?? ""] as [number, string],
	);
	return Decoration.set(
		Decoration.widget({
			widget: new FootnoteSectionWidget(items),
			block: true,
			side: 1,
		}).range(state.doc.length),
	);
}

const footnoteTooltip = hoverTooltip((view, pos, side) => {
	let node = syntaxTree(view.state).resolveInner(pos, side) as
		| SyntaxNodeRef["node"]
		| null;
	while (node && node.name !== "FootnoteReference") node = node.parent;
	if (!node) return null;
	const label = view.state.sliceDoc(node.from + 2, node.to - 1);
	const definition = view.state.field(footnoteTable).definitions.get(label);
	if (!definition) return null;
	return {
		pos: node.from,
		end: node.to,
		above: true,
		create: () => {
			const dom = document.createElement("div");
			dom.className = "cm-lp-fntip";
			dom.appendChild(renderInline(definition.text));
			return { dom };
		},
	};
});

export function livePreview(options: LivePreviewOptions) {
	const plugin = ViewPlugin.fromClass(
		class {
			decorations: DecorationSet;
			atomic: DecorationSet;
			constructor(view: EditorView) {
				({ decorations: this.decorations, atomic: this.atomic } =
					buildDecorations(view.state, view.visibleRanges, options));
			}
			update(update: ViewUpdate) {
				if (
					update.docChanged ||
					update.selectionSet ||
					update.viewportChanged ||
					syntaxTree(update.state) !== syntaxTree(update.startState) ||
					update.transactions.some((tr) =>
						tr.effects.some((e) => e.is(refreshImages)),
					)
				)
					({ decorations: this.decorations, atomic: this.atomic } =
						buildDecorations(update.state, update.view.visibleRanges, options));
			}
		},
		{
			decorations: (plugin) => plugin.decorations,
			provide: (plugin) =>
				EditorView.atomicRanges.of(
					(view) => view.plugin(plugin)?.atomic ?? Decoration.none,
				),
		},
	);
	return [footnoteTable, plugin, footnoteSection, footnoteTooltip];
}

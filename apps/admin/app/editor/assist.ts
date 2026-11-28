import {
	autocompletion,
	type CompletionContext,
} from "@codemirror/autocomplete";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { type Diagnostic, linter } from "@codemirror/lint";
import type { EditorState } from "@codemirror/state";
import { tags as t } from "@lezer/highlight";
import { CATEGORIES, isCategory } from "@repo/blog-content/category";
import { footnoteTable } from "./footnotes";
import { frontmatterLines } from "./livePreview";

function categoryCompletion(context: CompletionContext) {
	const fm = frontmatterLines(context.state);
	const line = context.state.doc.lineAt(context.pos);
	if (!fm || line.number <= fm.first || line.number >= fm.last) return null;
	const match = /^category:\s*/.exec(line.text);
	if (!match) return null;
	const from = line.from + match[0].length;
	if (context.pos < from) return null;
	return {
		from,
		to: line.to,
		options: CATEGORIES.map((category) => ({
			label: category,
			apply: `"${category}"`,
			type: "keyword",
		})),
		filter: false,
	};
}

export function diagnose(state: EditorState): Diagnostic[] {
	const diagnostics: Diagnostic[] = [];
	const fm = frontmatterLines(state);
	if (fm) {
		for (let n = fm.first + 1; n < fm.last; n++) {
			const line = state.doc.line(n);
			const match = /^category:\s*["']?([^"'\s]*)/.exec(line.text);
			if (match && !isCategory(match[1]))
				diagnostics.push({
					from: line.from,
					to: line.to,
					severity: "error",
					message: `category は ${CATEGORIES.join("・")} のどれかにしてください`,
				});
		}
	}
	const { references, definitions } = state.field(footnoteTable);
	const referenced = new Set(references.map((r) => r.label));
	for (const ref of references)
		if (!definitions.has(ref.label))
			diagnostics.push({
				from: ref.from,
				to: ref.to,
				severity: "warning",
				message: `脚注 [^${ref.label}] の定義がありません`,
			});
	for (const [label, def] of definitions)
		if (!referenced.has(label))
			diagnostics.push({
				from: def.from,
				to: def.to,
				severity: "warning",
				message: `脚注 [^${label}] はどこからも参照されていません`,
			});
	return diagnostics;
}

const darkPlus = HighlightStyle.define([
	{ tag: [t.keyword, t.bool, t.null, t.tagName, t.modifier], color: "#569cd6" },
	{ tag: [t.controlKeyword, t.moduleKeyword], color: "#c586c0" },
	{ tag: [t.string, t.special(t.string)], color: "#ce9178" },
	{ tag: t.comment, color: "#6a9955" },
	{ tag: [t.number, t.unit], color: "#b5cea8" },
	{
		tag: [t.function(t.variableName), t.function(t.propertyName)],
		color: "#dcdcaa",
	},
	{ tag: [t.variableName, t.propertyName, t.attributeName], color: "#9cdcfe" },
	{ tag: [t.typeName, t.className, t.namespace], color: "#4ec9b0" },
	{ tag: t.regexp, color: "#d16969" },
	{ tag: [t.operator, t.punctuation], color: "#d4d4d4" },
]);

export const assist = [
	autocompletion({ override: [categoryCompletion] }),
	linter((view) => diagnose(view.state), { delay: 400 }),
	syntaxHighlighting(darkPlus),
];

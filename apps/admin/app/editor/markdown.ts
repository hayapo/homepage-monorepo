import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";
import { Footnotes } from "./footnotes";

export const markdownSupport = () =>
	markdown({
		base: markdownLanguage,
		codeLanguages: languages,
		extensions: [Footnotes],
	});

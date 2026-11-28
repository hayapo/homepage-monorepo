import {
	type SimpleIcon,
	siJavascript,
	siPython,
	siRust,
	siTypescript,
} from "simple-icons";

export const MAX_LEVEL = 5;

type Language = {
	name: string;
	icon: SimpleIcon;
	/** 習熟度（1〜MAX_LEVEL） */
	level: number;
	/** ブランドカラーが黒のものは、ダークモードで見えるよう文字色を使う */
	monochrome?: boolean;
};

// shortcut: 習熟度は仮の値。あとで実際の値に直す
export const languages: Language[] = [
	{ name: "typescript", icon: siTypescript, level: 4 },
	{ name: "javascript", icon: siJavascript, level: 4 },
	{ name: "rust", icon: siRust, level: 2, monochrome: true },
	{ name: "python", icon: siPython, level: 2 },
];

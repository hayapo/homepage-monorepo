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
	level: number;
	monochrome?: boolean;
};

export const languages: Language[] = [
	{ name: "typescript", icon: siTypescript, level: 4 },
	{ name: "javascript", icon: siJavascript, level: 4 },
	{ name: "rust", icon: siRust, level: 2, monochrome: true },
	{ name: "python", icon: siPython, level: 2 },
];

import { describe, expect, it } from "vitest";
import { wrapTitle } from "./ogImage";

// 等幅を想定し、1 文字を幅 1 として測る
const measure = (text: string) => [...text].length;

describe("wrapTitle", () => {
	it("keeps English words whole and wraps Japanese by character", () => {
		expect(wrapTitle("Go の latest を入れる", 8, measure)).toEqual([
			"Go の",
			"latest を",
			"入れる",
		]);
	});

	it("ends the last line with an ellipsis when the title is too long", () => {
		expect(wrapTitle("あいうえおかきくけこ", 4, measure, 2)).toEqual([
			"あいうえ",
			"おかき…",
		]);
	});
});

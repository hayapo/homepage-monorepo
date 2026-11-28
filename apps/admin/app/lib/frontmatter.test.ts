import { describe, expect, it } from "vitest";
import {
	applyPublishDates,
	getField,
	setFields,
	todayInJapan,
	validateFrontmatter,
} from "./frontmatter";

const source = `---
title: Go の最新版
description: 説明
category: "tech"
coverImage: ./cover.webp
---

本文 publishedAt: これは本文
`;

describe("frontmatter", () => {
	it("reads quoted and unquoted values", () => {
		expect(getField(source, "title")).toBe("Go の最新版");
		expect(getField(source, "category")).toBe("tech");
		expect(getField(source, "missing")).toBeUndefined();
	});

	it("adds publishedAt on a new publish and leaves every other byte alone", () => {
		const out = applyPublishDates(source, "new", "2026-11-29");
		expect(out).toBe(
			source.replace(
				"coverImage: ./cover.webp\n",
				'coverImage: ./cover.webp\npublishedAt: "2026-11-29"\n',
			),
		);
	});

	it("keeps GitHub's publishedAt on update and sets updatedAt", () => {
		const draft = setFields(source, { publishedAt: "2099-01-01" });
		const out = applyPublishDates(draft, "update", "2026-11-29", "2023-06-11");
		expect(getField(out, "publishedAt")).toBe("2023-06-11");
		expect(getField(out, "updatedAt")).toBe("2026-11-29");
		expect(out.split("---\n")[2]).toBe(source.split("---\n")[2]);
	});

	it("keeps the draft's publishedAt when republishing an unpublished entry", () => {
		const draft = setFields(source, { publishedAt: "2023-06-11" });
		const out = applyPublishDates(draft, "republish", "2026-11-29");
		expect(getField(out, "publishedAt")).toBe("2023-06-11");
		expect(getField(out, "updatedAt")).toBe("2026-11-29");
	});

	it("removes a stray updatedAt on a new publish", () => {
		const out = applyPublishDates(
			setFields(source, { updatedAt: "2020-01-01" }),
			"new",
			"2026-11-29",
		);
		expect(getField(out, "updatedAt")).toBeUndefined();
	});

	it("validates the category against the blog's list", () => {
		expect(validateFrontmatter(source)).toBeNull();
		expect(validateFrontmatter(source.replace('"tech"', '"travel"'))).toMatch(
			/category/,
		);
		expect(validateFrontmatter("no frontmatter")).toMatch(/frontmatter/);
	});

	it("uses the date in Japan", () => {
		expect(todayInJapan(new Date("2026-11-28T15:30:00Z"))).toBe("2026-11-29");
	});
});

import { describe, expect, it } from "vitest";
import { deleteChanges, upsertChange } from "./github";
import {
	entryPath,
	isDraftId,
	isImageName,
	isSlug,
	referencedImages,
} from "./validate";

describe("input validation", () => {
	it("accepts only safe slugs, file names and draft ids", () => {
		expect(isSlug("install-with-go-latest-version")).toBe(true);
		for (const bad of [
			"",
			"../x",
			"a/b",
			"_draft",
			"A",
			"a--b",
			"-a",
			"a ",
			"a.b",
		])
			expect(isSlug(bad), bad).toBe(false);
		expect(isImageName("cover.webp")).toBe(true);
		for (const bad of ["../x.webp", "x.html", "x.webp/..", ".webp", "a b.png"])
			expect(isImageName(bad), bad).toBe(false);
		expect(isDraftId(crypto.randomUUID())).toBe(true);
		expect(isDraftId("1; DROP TABLE drafts")).toBe(false);
	});

	it("never builds a path outside the entry directory", () => {
		expect(entryPath("a", "b.webp")).toBe("apps/blog/app/entries/a/b.webp");
		expect(() => entryPath("../../x")).toThrow();
		expect(() => entryPath("a", "../../package.json")).toThrow();
		expect(() => upsertChange("a", "../x.webp", "sha")).toThrow();
		expect(() => deleteChanges("../a", ["index.mdx"])).toThrow();
	});

	it("deletes every file of an entry on unpublish", () => {
		expect(deleteChanges("post", ["index.mdx", "cover.webp"])).toEqual([
			{
				path: "apps/blog/app/entries/post/index.mdx",
				mode: "100644",
				type: "blob",
				sha: null,
			},
			{
				path: "apps/blog/app/entries/post/cover.webp",
				mode: "100644",
				type: "blob",
				sha: null,
			},
		]);
	});

	it("finds the local images an entry refers to", () => {
		const source =
			'---\ncoverImage: ./cover.webp\n---\n![a](./one.webp) ![b](https://x/y.png) ![c](./two.png "t")\n';
		expect(referencedImages(source).sort()).toEqual([
			"cover.webp",
			"one.webp",
			"two.png",
		]);
	});
});

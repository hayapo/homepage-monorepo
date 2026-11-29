import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	createDraft,
	type DraftStore,
	getDraft,
	listImages,
	putImage,
	saveDraft,
} from "./drafts";
import { ConflictError } from "./github";
import { publishDraft, unpublishEntry } from "./publish";

function fakeD1(): D1Database {
	const db = new DatabaseSync(":memory:");
	db.exec(
		readFileSync(
			new URL("../../migrations/0001_drafts.sql", import.meta.url),
			"utf8",
		),
	);
	return {
		prepare(sql: string) {
			let args: unknown[] = [];
			const statement = {
				bind(...values: unknown[]) {
					args = values;
					return statement;
				},
				run: async () => ({
					meta: {
						changes: Number(db.prepare(sql).run(...(args as never[])).changes),
					},
				}),
				first: async () => {
					const row = db.prepare(sql).get(...(args as never[]));
					return (row ? { ...row } : null) as never;
				},
				all: async () => ({
					results: db
						.prepare(sql)
						.all(...(args as never[]))
						.map((r) => ({ ...r })),
				}),
			};
			return statement;
		},
	} as unknown as D1Database;
}

function fakeR2(): R2Bucket & { objects: Map<string, Uint8Array> } {
	const objects = new Map<string, Uint8Array>();
	return {
		objects,
		put: async (key: string, value: ArrayBuffer | Uint8Array) =>
			void objects.set(key, new Uint8Array(value)),
		get: async (key: string) => {
			const bytes = objects.get(key);
			return bytes ? { arrayBuffer: async () => bytes.buffer } : null;
		},
		list: async ({ prefix }: { prefix: string }) => ({
			objects: [...objects.keys()]
				.filter((k) => k.startsWith(prefix))
				.map((key) => ({ key })),
			truncated: false,
		}),
		delete: async (keys: string[]) => {
			for (const key of keys) objects.delete(key);
		},
	} as unknown as R2Bucket & { objects: Map<string, Uint8Array> };
}

const ENTRIES = "apps/blog/app/entries";
const gh = { repo: "o/r", token: "t" };

function fakeGitHub(options: {
	files?: Record<string, string>;
	baseFiles?: Record<string, string>;
	refStatus?: number;
}) {
	const calls: { method: string; path: string; body?: unknown }[] = [];
	const blobs = new Map<string, string>(
		Object.entries(options.files ?? {}).map(([path, text]) => [
			`sha:${path}`,
			text,
		]),
	);
	let blobCount = 0;
	vi.stubGlobal("fetch", async (input: string, init: RequestInit = {}) => {
		const url = new URL(input);
		const path = url.pathname.replace("/repos/o/r", "");
		const method = init.method ?? "GET";
		const body = init.body ? JSON.parse(String(init.body)) : undefined;
		calls.push({ method, path, body });
		const json = (data: unknown, status = 200) =>
			new Response(JSON.stringify(data), { status });
		if (path === "/git/ref/heads/main")
			return json({ object: { sha: "head" } });
		if (path === "/git/trees/head")
			return json({
				truncated: false,
				tree: Object.keys(options.files ?? {}).map((p) => ({
					path: p,
					type: "blob",
					sha: `sha:${p}`,
				})),
			});
		if (path === "/git/trees/old") {
			const files = options.files ?? {};
			const base = options.baseFiles ?? files;
			return json({
				truncated: false,
				tree: Object.keys(base).map((p) => ({
					path: p,
					type: "blob",
					sha: base[p] === files[p] ? `sha:${p}` : `old-sha:${p}`,
				})),
			});
		}
		if (path.startsWith("/git/blobs/") && method === "GET")
			return json({
				content: Buffer.from(blobs.get(path.slice(11)) ?? "").toString(
					"base64",
				),
			});
		if (path === "/git/blobs")
			return json({ sha: `new-blob-${++blobCount}` }, 201);
		if (path === "/git/commits/head")
			return json({ tree: { sha: "base-tree" } });
		if (path === "/git/trees") return json({ sha: "new-tree" }, 201);
		if (path === "/git/commits") return json({ sha: "new-commit" }, 201);
		if (path === "/git/refs/heads/main")
			return json({}, options.refStatus ?? 200);
		return json({ message: "not faked" }, 404);
	});
	return {
		calls,
		tree: () =>
			calls.find((c) => c.path === "/git/trees")?.body as {
				tree: { path: string; sha: string | null }[];
			},
		committed: () => calls.some((c) => c.path === "/git/refs/heads/main"),
	};
}

const source = '---\ntitle: "T"\ncategory: "tech"\n---\n\n![](./a.webp)\n';

describe("publish and unpublish", () => {
	let env: DraftStore & { DRAFT_IMAGES: ReturnType<typeof fakeR2> };
	beforeEach(() => {
		env = { DB: fakeD1(), DRAFT_IMAGES: fakeR2() };
	});
	afterEach(() => vi.unstubAllGlobals());

	it("commits a new entry with its referenced images and then deletes the draft", async () => {
		const github = fakeGitHub({});
		const draft = await createDraft(env, {
			slug: "post",
			source,
			published_slug: null,
			base_commit: null,
		});
		await putImage(env, draft.id, "a.webp", new Uint8Array([1]));
		await putImage(env, draft.id, "unused.webp", new Uint8Array([2]));
		const result = await publishDraft(env, gh, draft.id, "2026-11-29");
		expect(result).toEqual({ slug: "post", commit: "new-commit", mode: "new" });
		expect(github.tree().tree.map((t) => t.path)).toEqual([
			`${ENTRIES}/post/index.mdx`,
			`${ENTRIES}/post/a.webp`,
		]);
		const indexBlob = github.calls.find((c) => c.path === "/git/blobs")
			?.body as { content: string };
		expect(Buffer.from(indexBlob.content, "base64").toString()).toContain(
			'publishedAt: "2026-11-29"',
		);
		expect(await getDraft(env, draft.id)).toBeNull();
		expect(env.DRAFT_IMAGES.objects.size).toBe(0);
	});

	it("commits the OG image even though the body does not reference it", async () => {
		const github = fakeGitHub({});
		const draft = await createDraft(env, {
			slug: "post",
			source,
			published_slug: null,
			base_commit: null,
		});
		await putImage(env, draft.id, "a.webp", new Uint8Array([1]));
		await putImage(env, draft.id, "og.png", new Uint8Array([3]));
		await publishDraft(env, gh, draft.id, "2026-11-29");
		expect(github.tree().tree.map((t) => t.path)).toEqual([
			`${ENTRIES}/post/index.mdx`,
			`${ENTRIES}/post/a.webp`,
			`${ENTRIES}/post/og.png`,
		]);
	});

	it("keeps the draft and its images when main moved during the commit", async () => {
		fakeGitHub({ refStatus: 422 });
		const draft = await createDraft(env, {
			slug: "post",
			source,
			published_slug: null,
			base_commit: null,
		});
		await putImage(env, draft.id, "a.webp", new Uint8Array([1]));
		await expect(publishDraft(env, gh, draft.id)).rejects.toBeInstanceOf(
			ConflictError,
		);
		expect((await getDraft(env, draft.id))?.id).toBe(draft.id);
		expect(await listImages(env, draft.id)).toEqual(["a.webp"]);
	});

	it("refuses to overwrite an existing entry with a new one", async () => {
		const github = fakeGitHub({
			files: { [`${ENTRIES}/post/index.mdx`]: source },
		});
		const draft = await createDraft(env, {
			slug: "post",
			source,
			published_slug: null,
			base_commit: null,
		});
		await expect(publishDraft(env, gh, draft.id)).rejects.toBeInstanceOf(
			ConflictError,
		);
		expect(github.committed()).toBe(false);
	});

	it("refuses an update when the entry changed on GitHub after it was opened", async () => {
		const github = fakeGitHub({
			files: { [`${ENTRIES}/post/index.mdx`]: source },
			baseFiles: { [`${ENTRIES}/post/index.mdx`]: "older text" },
		});
		const draft = await createDraft(env, {
			slug: "post",
			source,
			published_slug: "post",
			base_commit: "old",
		});
		await expect(publishDraft(env, gh, draft.id)).rejects.toBeInstanceOf(
			ConflictError,
		);
		expect(github.committed()).toBe(false);
	});

	it("keeps GitHub's publishedAt on update", async () => {
		const published = source.replace(
			"---\n\n",
			'publishedAt: "2023-06-11"\n---\n\n',
		);
		const github = fakeGitHub({
			files: {
				[`${ENTRIES}/post/index.mdx`]: published,
				[`${ENTRIES}/post/a.webp`]: "img",
				"README.md": "changed elsewhere",
			},
			baseFiles: {
				[`${ENTRIES}/post/index.mdx`]: published,
				[`${ENTRIES}/post/a.webp`]: "img",
				"README.md": "before",
			},
		});
		const edited = published.replace("2023-06-11", "2099-01-01");
		const draft = await createDraft(env, {
			slug: "post",
			source: edited,
			published_slug: "post",
			base_commit: "old",
		});
		const result = await publishDraft(env, gh, draft.id, "2026-11-29");
		expect(result.mode).toBe("update");
		const indexBlob = github.calls.find((c) => c.path === "/git/blobs")
			?.body as { content: string };
		const committed = Buffer.from(indexBlob.content, "base64").toString();
		expect(committed).toContain('publishedAt: "2023-06-11"');
		expect(committed).toContain('updatedAt: "2026-11-29"');
	});

	it("rejects a stale draft save", async () => {
		const draft = await createDraft(env, {
			slug: "post",
			source,
			published_slug: null,
			base_commit: null,
		});
		await saveDraft(env, draft.id, 1, {
			slug: "post",
			source: `${source}more`,
		});
		await expect(
			saveDraft(env, draft.id, 1, { slug: "post", source }),
		).rejects.toBeInstanceOf(ConflictError);
	});

	it("moves an unpublished entry, images included, back to drafts", async () => {
		const github = fakeGitHub({
			files: {
				[`${ENTRIES}/post/index.mdx`]: source,
				[`${ENTRIES}/post/a.webp`]: "img",
			},
		});
		const { draftId } = await unpublishEntry(env, gh, "post");
		expect(github.tree().tree).toEqual([
			{
				path: `${ENTRIES}/post/index.mdx`,
				mode: "100644",
				type: "blob",
				sha: null,
			},
			{
				path: `${ENTRIES}/post/a.webp`,
				mode: "100644",
				type: "blob",
				sha: null,
			},
		]);
		expect((await getDraft(env, draftId))?.source).toBe(source);
		expect(await listImages(env, draftId)).toEqual(["a.webp"]);
	});

	it("removes the copied draft again when the unpublish commit fails", async () => {
		fakeGitHub({
			files: { [`${ENTRIES}/post/index.mdx`]: source },
			refStatus: 422,
		});
		await expect(unpublishEntry(env, gh, "post")).rejects.toBeInstanceOf(
			ConflictError,
		);
		expect(await env.DB.prepare("SELECT * FROM drafts").all()).toEqual({
			results: [],
		});
	});

	it("refuses to publish an image that is in neither R2 nor GitHub", async () => {
		const github = fakeGitHub({});
		const draft = await createDraft(env, {
			slug: "post",
			source,
			published_slug: null,
			base_commit: null,
		});
		await expect(publishDraft(env, gh, draft.id)).rejects.toThrow(/a\.webp/);
		expect(github.committed()).toBe(false);
		expect((await getDraft(env, draft.id))?.id).toBe(draft.id);
	});

	it("refuses to unpublish when a file could not be kept in the draft", async () => {
		const github = fakeGitHub({
			files: {
				[`${ENTRIES}/post/index.mdx`]: source,
				[`${ENTRIES}/post/Diagram.GIF`]: "gif",
			},
		});
		await expect(unpublishEntry(env, gh, "post")).rejects.toThrow(
			/Diagram\.GIF/,
		);
		expect(github.committed()).toBe(false);
	});
});

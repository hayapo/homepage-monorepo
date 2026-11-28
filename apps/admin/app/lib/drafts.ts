import { ConflictError } from "./github";
import { imageType } from "./validate";

export type Draft = {
	id: string;
	slug: string;
	source: string;
	published_slug: string | null;
	base_commit: string | null;
	version: number;
	updated_at: string;
};

export type DraftStore = { DB: D1Database; DRAFT_IMAGES: R2Bucket };

const imageKey = (id: string, name: string) => `drafts/${id}/${name}`;

export async function listDrafts(env: DraftStore): Promise<Draft[]> {
	const { results } = await env.DB.prepare(
		"SELECT * FROM drafts ORDER BY updated_at DESC",
	).all<Draft>();
	return results;
}

export async function getDraft(
	env: DraftStore,
	id: string,
): Promise<Draft | null> {
	return env.DB.prepare("SELECT * FROM drafts WHERE id = ?")
		.bind(id)
		.first<Draft>();
}

export async function draftForPublished(
	env: DraftStore,
	slug: string,
): Promise<Draft | null> {
	return env.DB.prepare("SELECT * FROM drafts WHERE published_slug = ?")
		.bind(slug)
		.first<Draft>();
}

export async function createDraft(
	env: DraftStore,
	draft: Pick<Draft, "slug" | "source" | "published_slug" | "base_commit">,
): Promise<Draft> {
	const row: Draft = {
		...draft,
		id: crypto.randomUUID(),
		version: 1,
		updated_at: new Date().toISOString(),
	};
	await env.DB.prepare(
		"INSERT INTO drafts (id, slug, source, published_slug, base_commit, version, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
	)
		.bind(
			row.id,
			row.slug,
			row.source,
			row.published_slug,
			row.base_commit,
			row.version,
			row.updated_at,
		)
		.run();
	return row;
}

export async function saveDraft(
	env: DraftStore,
	id: string,
	version: number,
	fields: Pick<Draft, "slug" | "source">,
): Promise<Draft> {
	const updated_at = new Date().toISOString();
	const result = await env.DB.prepare(
		"UPDATE drafts SET slug = ?, source = ?, version = version + 1, updated_at = ? WHERE id = ? AND version = ?",
	)
		.bind(fields.slug, fields.source, updated_at, id, version)
		.run();
	if (result.meta.changes !== 1)
		throw new ConflictError(
			"別のタブか端末で先に保存されています。開き直してください",
		);
	const draft = await getDraft(env, id);
	if (!draft) throw new Error("draft disappeared");
	return draft;
}

export async function deleteDraft(env: DraftStore, id: string): Promise<void> {
	const names = await listImages(env, id);
	if (names.length > 0)
		await env.DRAFT_IMAGES.delete(names.map((name) => imageKey(id, name)));
	await env.DB.prepare("DELETE FROM drafts WHERE id = ?").bind(id).run();
}

export async function listImages(
	env: DraftStore,
	id: string,
): Promise<string[]> {
	const prefix = `drafts/${id}/`;
	const names: string[] = [];
	let cursor: string | undefined;
	do {
		const page = await env.DRAFT_IMAGES.list({ prefix, cursor });
		names.push(
			...page.objects.map((object) => object.key.slice(prefix.length)),
		);
		cursor = page.truncated ? page.cursor : undefined;
	} while (cursor);
	return names;
}

export async function putImage(
	env: DraftStore,
	id: string,
	name: string,
	bytes: ArrayBuffer | Uint8Array,
): Promise<void> {
	await env.DRAFT_IMAGES.put(imageKey(id, name), bytes, {
		httpMetadata: { contentType: imageType(name) },
	});
}

export async function getImage(
	env: DraftStore,
	id: string,
	name: string,
): Promise<Uint8Array<ArrayBuffer> | null> {
	const object = await env.DRAFT_IMAGES.get(imageKey(id, name));
	return object ? new Uint8Array(await object.arrayBuffer()) : null;
}

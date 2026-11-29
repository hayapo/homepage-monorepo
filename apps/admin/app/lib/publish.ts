import {
	createDraft,
	type DraftStore,
	deleteDraft,
	draftForPublished,
	getDraft,
	getImage,
	listImages,
	putImage,
} from "./drafts";
import {
	applyPublishDates,
	getField,
	type PublishMode,
	todayInJapan,
	validateFrontmatter,
} from "./frontmatter";
import {
	blob,
	blobText,
	ConflictError,
	commit,
	createBlob,
	deleteChanges,
	entryFiles,
	filesOf,
	type GitHub,
	headCommit,
	sameFiles,
	type TreeChange,
	upsertChange,
} from "./github";
import { isImageName, isSlug, referencedImages } from "./validate";

export class InputError extends Error {}

/** 記事の OG 画像のファイル名。ブログは entries/<slug>/og.png を og:image にする */
export const OG_IMAGE = "og.png";

export async function publishDraft(
	env: DraftStore,
	gh: GitHub,
	id: string,
	today = todayInJapan(),
): Promise<{ slug: string; commit: string; mode: PublishMode }> {
	const draft = await getDraft(env, id);
	if (!draft) throw new InputError("下書きが見つかりません");
	if (!isSlug(draft.slug))
		throw new InputError("slug は英小文字・数字・ハイフンにしてください");
	const invalid = validateFrontmatter(draft.source);
	if (invalid) throw new InputError(invalid);

	const head = await headCommit(gh);
	const existing = filesOf(await entryFiles(gh, head), draft.slug);
	let mode: PublishMode;
	let currentPublishedAt: string | undefined;
	if (draft.published_slug) {
		if (draft.published_slug !== draft.slug)
			throw new InputError("公開中の記事の slug は変えられません");
		const index = existing.get("index.mdx");
		if (!index) throw new ConflictError("公開中の記事が GitHub にありません");
		if (
			!draft.base_commit ||
			(draft.base_commit !== head &&
				!sameFiles(
					filesOf(await entryFiles(gh, draft.base_commit), draft.slug),
					existing,
				))
		)
			throw new ConflictError(
				"開いたあとで GitHub 上の記事が変わっています。開き直してください",
			);
		mode = "update";
		currentPublishedAt = getField(await blobText(gh, index), "publishedAt");
	} else {
		if (existing.size > 0)
			throw new ConflictError(`slug「${draft.slug}」の記事はすでにあります`);
		mode = getField(draft.source, "publishedAt") ? "republish" : "new";
	}

	const source = applyPublishDates(
		draft.source,
		mode,
		today,
		currentPublishedAt,
	);
	const uploaded = new Set(await listImages(env, id));
	const changes: TreeChange[] = [
		upsertChange(
			draft.slug,
			"index.mdx",
			await createBlob(gh, new TextEncoder().encode(source)),
		),
	];
	const names = new Set(referencedImages(source));
	// 管理画面が公開時に描いた OG 画像は、本文から参照しなくてもコミットに含める
	if (uploaded.has(OG_IMAGE)) names.add(OG_IMAGE);
	for (const name of names) {
		if (!uploaded.has(name)) {
			if (existing.has(name)) continue;
			throw new InputError(
				`画像 ${name} がありません。画像を追加し直して下書き保存してください`,
			);
		}
		const bytes = await getImage(env, id, name);
		if (bytes)
			changes.push(upsertChange(draft.slug, name, await createBlob(gh, bytes)));
	}
	const verb = mode === "update" ? "update" : "publish";
	const sha = await commit(gh, head, `blog: ${verb} ${draft.slug}`, changes);
	await deleteDraft(env, id);
	return { slug: draft.slug, commit: sha, mode };
}

export async function unpublishEntry(
	env: DraftStore,
	gh: GitHub,
	slug: string,
): Promise<{ draftId: string; commit: string }> {
	if (!isSlug(slug)) throw new InputError("slug が不正です");
	const head = await headCommit(gh);
	const files = filesOf(await entryFiles(gh, head), slug);
	const index = files.get("index.mdx");
	if (!index) throw new InputError("公開中の記事が見つかりません");
	const unknown = [...files.keys()].filter(
		(name) => name !== "index.mdx" && !isImageName(name),
	);
	if (unknown.length > 0)
		throw new InputError(
			`下書きに移せないファイルがあるため非公開にできません: ${unknown.join(", ")}`,
		);
	if (await draftForPublished(env, slug))
		throw new InputError(
			"この記事を編集中の下書きがあります。先に更新するか削除してください",
		);

	const draft = await createDraft(env, {
		slug,
		source: await blobText(gh, index),
		published_slug: null,
		base_commit: head,
	});
	try {
		for (const [name, sha] of files)
			if (name !== "index.mdx")
				await putImage(env, draft.id, name, await blob(gh, sha));
		const sha = await commit(
			gh,
			head,
			`blog: unpublish ${slug}`,
			deleteChanges(slug, files.keys()),
		);
		return { draftId: draft.id, commit: sha };
	} catch (error) {
		await deleteDraft(env, draft.id);
		throw error;
	}
}

import { isCategory } from "@repo/blog-content/category";
import { type Env, Hono } from "hono";
import {
	createDraft,
	deleteDraft,
	draftForPublished,
	getDraft,
	getImage,
	listImages,
	putImage,
	saveDraft,
} from "./drafts";
import {
	listDraftSummaries,
	listPublished,
	readGitHub,
	readPublished,
	readPublishedFile,
} from "./entries";
import { getField } from "./frontmatter";
import { blob, ConflictError, GitHubError } from "./github";
import { type GitHubEnv, useGitHubToken } from "./oauth";
import { InputError, publishDraft, unpublishEntry } from "./publish";
import {
	imageType,
	isDraftId,
	isImageName,
	isSlug,
	MAX_IMAGE_BYTES,
	MAX_SOURCE_BYTES,
} from "./validate";

const imageHeaders = (name: string) => ({
	"content-type": imageType(name),
	"content-security-policy":
		"default-src 'none'; style-src 'unsafe-inline'; sandbox",
	"x-content-type-options": "nosniff",
	"cache-control": "private, max-age=300",
});

type DraftBody = {
	slug?: unknown;
	source?: unknown;
	version?: unknown;
	published_slug?: unknown;
	base_commit?: unknown;
};

function draftFields(body: DraftBody): { slug: string; source: string } {
	const { slug, source } = body;
	if (
		typeof source !== "string" ||
		new TextEncoder().encode(source).length > MAX_SOURCE_BYTES
	)
		throw new InputError("本文が不正か、大きすぎます");
	if (!isSlug(slug))
		throw new InputError("slug は英小文字・数字・ハイフンにしてください");
	const category = getField(source, "category");
	if (category !== undefined && !isCategory(category))
		throw new InputError("category は tech・life・poem のどれかにしてください");
	return { slug, source };
}

const gh = new Hono<GitHubEnv>()
	.use(useGitHubToken)
	.post("/drafts/:id/publish", async (c) => {
		const id = c.req.param("id");
		if (!isDraftId(id)) return c.notFound();
		return c.json(
			await publishDraft(
				c.env,
				{ repo: c.env.GITHUB_REPO, token: c.var.githubToken },
				id,
			),
		);
	})
	.post("/revoke", (c) => c.body(null, 204))
	.post("/entries/:slug/unpublish", async (c) =>
		c.json(
			await unpublishEntry(
				c.env,
				{ repo: c.env.GITHUB_REPO, token: c.var.githubToken },
				c.req.param("slug"),
			),
		),
	);

export const api = new Hono<Env>()
	.get("/entries", async (c) =>
		c.json({
			published: await listPublished(readGitHub(c.env)),
			drafts: await listDraftSummaries(c.env),
		}),
	)
	.get("/entries/:slug/files/:name", async (c) => {
		const { slug, name } = c.req.param();
		if (!isSlug(slug) || !isImageName(name)) return c.notFound();
		const github = readGitHub(c.env);
		const sha = await readPublishedFile(github, slug, name);
		if (!sha) return c.notFound();
		return c.body(await blob(github, sha), 200, imageHeaders(name));
	})
	.get("/entries/:slug", async (c) => {
		const slug = c.req.param("slug");
		if (!isSlug(slug)) return c.notFound();
		const entry = await readPublished(readGitHub(c.env), slug);
		return entry ? c.json(entry) : c.notFound();
	})
	.post("/drafts", async (c) => {
		const body = await c.req.json<DraftBody>();
		const fields = draftFields(body);
		const publishedSlug = body.published_slug ?? null;
		if (publishedSlug !== null) {
			if (
				!isSlug(publishedSlug) ||
				typeof body.base_commit !== "string" ||
				!/^[0-9a-f]{40}$/.test(body.base_commit)
			)
				throw new InputError("公開中の記事の情報が不正です");
			const existing = await draftForPublished(c.env, publishedSlug);
			if (existing)
				throw new ConflictError(
					"この記事の下書きはすでにあります。一覧から開いてください",
				);
		}
		const draft = await createDraft(c.env, {
			...fields,
			published_slug: publishedSlug,
			base_commit: publishedSlug ? (body.base_commit as string) : null,
		});
		return c.json(
			{ id: draft.id, version: draft.version, updated_at: draft.updated_at },
			201,
		);
	})
	.get("/drafts/:id", async (c) => {
		const id = c.req.param("id");
		const draft = isDraftId(id) ? await getDraft(c.env, id) : null;
		return draft ? c.json(draft) : c.notFound();
	})
	.put("/drafts/:id", async (c) => {
		const id = c.req.param("id");
		if (!isDraftId(id)) return c.notFound();
		const body = await c.req.json<DraftBody>();
		if (typeof body.version !== "number")
			throw new InputError("version がありません");
		const draft = await saveDraft(c.env, id, body.version, draftFields(body));
		return c.json({ version: draft.version, updated_at: draft.updated_at });
	})
	.delete("/drafts/:id", async (c) => {
		const id = c.req.param("id");
		if (!isDraftId(id)) return c.notFound();
		await deleteDraft(c.env, id);
		return c.body(null, 204);
	})
	.put("/drafts/:id/files/:name", async (c) => {
		const { id, name } = c.req.param();
		if (!isDraftId(id) || !isImageName(name)) return c.notFound();
		if (!(await getDraft(c.env, id))) return c.notFound();
		if (c.req.header("content-type") !== imageType(name))
			throw new InputError("画像の形式がファイル名と合いません");
		const bytes = await c.req.arrayBuffer();
		if (bytes.byteLength > MAX_IMAGE_BYTES)
			throw new InputError("画像は 5MB までです");
		await putImage(c.env, id, name, bytes);
		return c.body(null, 204);
	})
	.get("/drafts/:id/files", async (c) => {
		const id = c.req.param("id");
		return isDraftId(id) ? c.json(await listImages(c.env, id)) : c.notFound();
	})
	.get("/drafts/:id/files/:name", async (c) => {
		const { id, name } = c.req.param();
		if (!isDraftId(id) || !isImageName(name)) return c.notFound();
		const bytes = await getImage(c.env, id, name);
		return bytes ? c.body(bytes, 200, imageHeaders(name)) : c.notFound();
	})
	.route("/gh", gh)
	.onError((error, c) => {
		if (error instanceof InputError)
			return c.json({ error: error.message }, 400);
		if (error instanceof ConflictError)
			return c.json({ error: error.message }, 409);
		console.error(error);
		if (error instanceof GitHubError && error.status === 401)
			return c.json(
				{ error: "GitHub の認証が切れています。もう一度やり直してください" },
				401,
			);
		if (
			error instanceof GitHubError &&
			(error.status === 403 || error.status === 404)
		)
			return c.json(
				{
					error:
						"GitHub が書き込みを拒否しました。GitHub App の Contents の権限が Read and write か、homepage-monorepo にインストールされているかを確かめてください",
				},
				403,
			);
		return c.json({ error: "サーバーでエラーが起きました" }, 500);
	});

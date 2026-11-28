import type { Env } from "hono";
import { type Draft, type DraftStore, listDrafts } from "./drafts";
import { getField } from "./frontmatter";
import {
	blobText,
	entryFiles,
	filesOf,
	type GitHub,
	headCommit,
	publishedSlugs,
} from "./github";

export type PublishedEntry = {
	slug: string;
	title: string;
	category: string;
	publishedAt: string;
	updatedAt?: string;
};

export type DraftSummary = Pick<
	Draft,
	"id" | "slug" | "published_slug" | "updated_at"
> & { title: string; category: string };

export const readGitHub = (env: Env["Bindings"]): GitHub => ({
	repo: env.GITHUB_REPO,
	token: env.GITHUB_READ_TOKEN,
});

export async function listPublished(gh: GitHub): Promise<PublishedEntry[]> {
	const head = await headCommit(gh);
	const cacheKey = new Request(`https://admin.cache/published/${head}`);
	const cache =
		typeof caches === "undefined" ? undefined : await caches.open("admin");
	const cached = await cache?.match(cacheKey);
	if (cached) return cached.json();

	const slugs = publishedSlugs(await entryFiles(gh, head));
	const entries = await Promise.all(
		[...slugs].map(async ([slug, sha]) => {
			const source = await blobText(gh, sha);
			return {
				slug,
				title: getField(source, "title") ?? slug,
				category: getField(source, "category") ?? "",
				publishedAt: getField(source, "publishedAt") ?? "",
				updatedAt: getField(source, "updatedAt"),
			};
		}),
	);
	entries.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
	await cache?.put(
		cacheKey,
		new Response(JSON.stringify(entries), {
			headers: { "cache-control": "max-age=86400" },
		}),
	);
	return entries;
}

export async function listDraftSummaries(
	env: DraftStore,
): Promise<DraftSummary[]> {
	return (await listDrafts(env)).map((draft) => ({
		id: draft.id,
		slug: draft.slug,
		published_slug: draft.published_slug,
		updated_at: draft.updated_at,
		title: getField(draft.source, "title") ?? "(無題)",
		category: getField(draft.source, "category") ?? "",
	}));
}

export async function readPublished(
	gh: GitHub,
	slug: string,
): Promise<{ source: string; head: string; files: string[] } | null> {
	const head = await headCommit(gh);
	const files = filesOf(await entryFiles(gh, head), slug);
	const index = files.get("index.mdx");
	if (!index) return null;
	return { source: await blobText(gh, index), head, files: [...files.keys()] };
}

export async function readPublishedFile(
	gh: GitHub,
	slug: string,
	name: string,
): Promise<string | null> {
	const head = await headCommit(gh);
	return filesOf(await entryFiles(gh, head), slug).get(name) ?? null;
}

import { base64 } from "./crypto";
import { ENTRIES_DIR, entryPath } from "./validate";

const API = "https://api.github.com";
const BRANCH = "main";

export class GitHubError extends Error {
	constructor(
		readonly status: number,
		message: string,
	) {
		super(message);
	}
}

export class ConflictError extends Error {}

export type GitHub = { repo: string; token: string };

type TreeItem = { path: string; type: string; sha: string };
export type TreeChange = {
	path: string;
	mode: "100644";
	type: "blob";
	sha: string | null;
};

async function call<T>(
	gh: GitHub,
	path: string,
	init: RequestInit = {},
): Promise<T> {
	// 開発サーバーでは .dev.vars がなくても公開リポジトリを読めるよう、認証なしで送る。本番ではトークンなしで送らない
	if (!gh.token && !import.meta.env.DEV)
		throw new Error("GitHub のトークンがありません");
	const response = await fetch(`${API}${path}`, {
		...init,
		headers: {
			accept: "application/vnd.github+json",
			...(gh.token ? { authorization: `Bearer ${gh.token}` } : {}),
			"user-agent": "hayapo-blog-admin",
			"x-github-api-version": "2022-11-28",
			...(init.body ? { "content-type": "application/json" } : {}),
		},
	});
	if (!response.ok)
		throw new GitHubError(
			response.status,
			`GitHub ${init.method ?? "GET"} ${path}: ${response.status}`,
		);
	return (response.status === 204 ? undefined : await response.json()) as T;
}

const repo = (gh: GitHub) => `/repos/${gh.repo}`;

export async function headCommit(gh: GitHub): Promise<string> {
	const ref = await call<{ object: { sha: string } }>(
		gh,
		`${repo(gh)}/git/ref/heads/${BRANCH}`,
	);
	return ref.object.sha;
}

export async function entryFiles(
	gh: GitHub,
	commit: string,
): Promise<TreeItem[]> {
	const { tree, truncated } = await call<{
		tree: TreeItem[];
		truncated: boolean;
	}>(gh, `${repo(gh)}/git/trees/${commit}?recursive=1`);
	if (truncated)
		throw new Error("GitHub の tree が大きすぎて取得しきれませんでした");
	return tree.filter(
		(item) => item.type === "blob" && item.path.startsWith(`${ENTRIES_DIR}/`),
	);
}

export function filesOf(items: TreeItem[], slug: string): Map<string, string> {
	const prefix = `${ENTRIES_DIR}/${slug}/`;
	return new Map(
		items
			.filter((item) => item.path.startsWith(prefix))
			.map((item) => [item.path.slice(prefix.length), item.sha]),
	);
}

export function publishedSlugs(items: TreeItem[]): Map<string, string> {
	const slugs = new Map<string, string>();
	for (const item of items) {
		const match = /^([^/_][^/]*)\/index\.mdx$/.exec(
			item.path.slice(ENTRIES_DIR.length + 1),
		);
		if (match) slugs.set(match[1], item.sha);
	}
	return slugs;
}

export async function blob(
	gh: GitHub,
	sha: string,
): Promise<Uint8Array<ArrayBuffer>> {
	const { content } = await call<{ content: string }>(
		gh,
		`${repo(gh)}/git/blobs/${sha}`,
	);
	return Uint8Array.from(atob(content.replace(/\n/g, "")), (c) =>
		c.charCodeAt(0),
	);
}

export async function blobText(gh: GitHub, sha: string): Promise<string> {
	return new TextDecoder().decode(await blob(gh, sha));
}

export function sameFiles(
	a: Map<string, string>,
	b: Map<string, string>,
): boolean {
	return (
		a.size === b.size && [...a].every(([name, sha]) => b.get(name) === sha)
	);
}

export function upsertChange(
	slug: string,
	file: string,
	sha: string,
): TreeChange {
	return { path: entryPath(slug, file), mode: "100644", type: "blob", sha };
}

export function deleteChanges(
	slug: string,
	files: Iterable<string>,
): TreeChange[] {
	const dir = entryPath(slug).slice(0, -"index.mdx".length);
	return [...files].map((file) => ({
		path: `${dir}${file}`,
		mode: "100644",
		type: "blob",
		sha: null,
	}));
}

export async function createBlob(
	gh: GitHub,
	bytes: Uint8Array,
): Promise<string> {
	const { sha } = await call<{ sha: string }>(gh, `${repo(gh)}/git/blobs`, {
		method: "POST",
		body: JSON.stringify({ content: base64(bytes), encoding: "base64" }),
	});
	return sha;
}

export async function commit(
	gh: GitHub,
	parent: string,
	message: string,
	changes: TreeChange[],
): Promise<string> {
	const parentCommit = await call<{ tree: { sha: string } }>(
		gh,
		`${repo(gh)}/git/commits/${parent}`,
	);
	const tree = await call<{ sha: string }>(gh, `${repo(gh)}/git/trees`, {
		method: "POST",
		body: JSON.stringify({ base_tree: parentCommit.tree.sha, tree: changes }),
	});
	const created = await call<{ sha: string }>(gh, `${repo(gh)}/git/commits`, {
		method: "POST",
		body: JSON.stringify({ message, tree: tree.sha, parents: [parent] }),
	});
	try {
		await call(gh, `${repo(gh)}/git/refs/heads/${BRANCH}`, {
			method: "PATCH",
			body: JSON.stringify({ sha: created.sha, force: false }),
		});
	} catch (error) {
		if (error instanceof GitHubError && error.status === 422)
			throw new ConflictError("main が先に進んでいます。開き直してください");
		throw error;
	}
	return created.sha;
}

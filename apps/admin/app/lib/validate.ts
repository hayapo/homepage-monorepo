export const ENTRIES_DIR = "apps/blog/app/entries";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FILE_RE = /^[a-z0-9_-]+\.(webp|png|jpe?g|svg)$/;
const UUID_RE =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_SOURCE_BYTES = 1024 * 1024;

const IMAGE_TYPES: Record<string, string> = {
	webp: "image/webp",
	png: "image/png",
	jpg: "image/jpeg",
	jpeg: "image/jpeg",
	svg: "image/svg+xml",
};

export const isSlug = (value: unknown): value is string =>
	typeof value === "string" && value.length <= 100 && SLUG_RE.test(value);

export const isImageName = (value: unknown): value is string =>
	typeof value === "string" && value.length <= 100 && FILE_RE.test(value);

export const isDraftId = (value: unknown): value is string =>
	typeof value === "string" && UUID_RE.test(value);

export function imageType(name: string): string {
	return IMAGE_TYPES[name.slice(name.lastIndexOf(".") + 1)];
}

export function entryPath(slug: string, file = "index.mdx"): string {
	if (!isSlug(slug)) throw new Error(`invalid slug: ${slug}`);
	if (file !== "index.mdx" && !isImageName(file))
		throw new Error(`invalid file name: ${file}`);
	return `${ENTRIES_DIR}/${slug}/${file}`;
}

export function referencedImages(source: string): string[] {
	const names = new Set<string>();
	for (const match of source.matchAll(/\]\(\.\/([^)\s]+)/g))
		names.add(match[1]);
	for (const match of source.matchAll(/^coverImage:\s*["']?\.\/([^"'\s]+)/gm))
		names.add(match[1]);
	return [...names].filter(isImageName);
}

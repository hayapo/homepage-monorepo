import { isCategory } from "@repo/blog-content/category";

type Block = { lines: string[]; end: number };

function block(source: string): Block | null {
	const lines = source.split("\n");
	if (lines[0] !== "---") return null;
	const end = lines.indexOf("---", 1);
	return end === -1 ? null : { lines, end };
}

const keyOf = (line: string) => /^([A-Za-z][\w-]*):/.exec(line)?.[1];

export function getField(source: string, key: string): string | undefined {
	const fm = block(source);
	if (!fm) return undefined;
	for (const line of fm.lines.slice(1, fm.end)) {
		if (keyOf(line) !== key) continue;
		const value = line.slice(key.length + 1).trim();
		return value.replace(/^(["'])(.*)\1$/, "$2");
	}
	return undefined;
}

export function setFields(
	source: string,
	fields: Record<string, string | null>,
): string {
	const fm = block(source);
	if (!fm) throw new Error("frontmatter がありません");
	const { lines } = fm;
	let end = fm.end;
	for (const [key, value] of Object.entries(fields)) {
		const index = lines.slice(1, end).findIndex((l) => keyOf(l) === key) + 1;
		if (value === null) {
			if (index > 0) {
				lines.splice(index, 1);
				end--;
			}
		} else if (index > 0) {
			lines[index] = `${key}: "${value}"`;
		} else {
			lines.splice(end, 0, `${key}: "${value}"`);
			end++;
		}
	}
	return lines.join("\n");
}

export function validateFrontmatter(source: string): string | null {
	if (!block(source)) return "先頭に --- で囲んだ frontmatter が必要です";
	if (!getField(source, "title")) return "title を入れてください";
	const category = getField(source, "category");
	if (!isCategory(category))
		return "category は tech・life・poem のどれかにしてください";
	return null;
}

export function todayInJapan(now = new Date()): string {
	return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(
		now,
	);
}

export type PublishMode = "new" | "update" | "republish";

export function applyPublishDates(
	source: string,
	mode: PublishMode,
	today: string,
	currentPublishedAt?: string,
): string {
	if (mode === "new")
		return setFields(source, { publishedAt: today, updatedAt: null });
	const publishedAt =
		mode === "update" ? currentPublishedAt : getField(source, "publishedAt");
	return setFields(source, {
		publishedAt: publishedAt || today,
		updatedAt: today,
	});
}

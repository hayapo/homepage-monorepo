export const CATEGORIES = ["tech", "life", "poem"] as const;

export type Category = (typeof CATEGORIES)[number];

export function isCategory(value: string | undefined): value is Category {
	return CATEGORIES.includes(value as Category);
}

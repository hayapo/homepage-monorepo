export const blogBase = import.meta.env.BASE_URL;

export function blogUrl(path = "/"): string {
	return `${blogBase}${path.replace(/^\/+/, "")}`;
}

export const homeUrl = import.meta.env.DEV ? "/" : "https://hayapo.dev/";

export function absoluteUrl(path: string): string {
	return `${import.meta.env.DEV ? "http://localhost:5173" : "https://hayapo.dev"}${path}`;
}

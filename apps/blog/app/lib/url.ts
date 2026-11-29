export const blogBase = import.meta.env.BASE_URL;

/** Join a blog-relative path to the build-time public base URL. */
export function blogUrl(path = "/"): string {
	return `${blogBase}${path.replace(/^\/+/, "")}`;
}

/** ホームページ（apps/homepage）の URL。開発中は turborepo で起動した dev サーバーに飛ばす */
export const homeUrl = import.meta.env.DEV
	? "http://localhost:5173/"
	: "https://hayapo.dev/";

/** OGP 用に、blogUrl() などで作ったパスを絶対 URL にする */
export function absoluteUrl(path: string): string {
	return `${import.meta.env.DEV ? "http://localhost:5174" : "https://hayapo.dev"}${path}`;
}

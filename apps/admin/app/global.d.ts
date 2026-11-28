import type {} from "hono";

declare module "hono" {
	interface ContextRenderer {
		(
			content: string | Promise<string>,
			props?: { title?: string },
		): Response | Promise<Response>;
	}
	interface Env {
		Variables: { email: string };
		Bindings: {
			ASSETS: Fetcher;
			DB: D1Database;
			DRAFT_IMAGES: R2Bucket;
			GITHUB_REPO: string;
			ALLOWED_GITHUB_LOGIN: string;
			ACCESS_TEAM_DOMAIN: string;
			ACCESS_AUD: string;
			ACCESS_ALLOWED_EMAIL: string;
			GITHUB_APP_CLIENT_ID: string;
			GITHUB_APP_CLIENT_SECRET: string;
			COOKIE_KEY: string;
			GITHUB_READ_TOKEN: string;
		};
	}
}

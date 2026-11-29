import type {} from "hono";

declare module "hono" {
	type ContextRenderer = (
		content: string | Promise<string>,
		props?: { title?: string; description?: string; image?: string },
	) => Response | Promise<Response>;
	interface Env {
		Variables: object;
		Bindings: object;
	}
}

import { type Env, Hono } from "hono";
import { showRoutes } from "hono/dev";
import { createApp } from "honox/server";
import { getEntryByEntryName } from "./lib/entries";
import { blogBase, blogUrl } from "./lib/url";

const blog = createApp({
	app: new Hono<Env>({ strict: false }),
	trailingSlash: false,
	init(_app) {},
});

const app = new Hono<Env>({ strict: false })
	.route(blogBase.replace(/\/$/, ""), blog)
	.get(`${blogBase}:slug`, (c) => {
		const slug = c.req.param("slug");
		if (!slug) return c.notFound();
		return getEntryByEntryName(slug)
			? c.redirect(blogUrl(`/entries/${slug}/`), 301)
			: c.notFound();
	});

showRoutes(app);

export default app;

import { type Env, Hono } from "hono";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import { createApp } from "honox/server";
import { requireAccess } from "./lib/access";
import { api } from "./lib/api";
import { serveAsset } from "./lib/assets";
import { oauth } from "./lib/oauth";

const base = new Hono<Env>()
	.use(requireAccess)
	.use(csrf())
	.use(
		secureHeaders({
			xFrameOptions: "DENY",
			referrerPolicy: "same-origin",
		}),
	)
	.route("/api", api)
	.route("/auth/github", oauth);

const app = createApp({ app: base });

app.notFound((c) =>
	import.meta.env.DEV
		? c.text("Not Found", 404)
		: serveAsset(c.env.ASSETS, c.req.raw),
);

export default app;

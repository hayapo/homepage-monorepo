import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { describe, expect, it } from "vitest";
import { serveAsset } from "./assets";

function immutableAssets(): Fetcher {
	return {
		fetch: async () => {
			const response = new Response("body{}", {
				headers: { "content-type": "text/css" },
			});
			const fail = () => {
				throw new TypeError("Can't modify immutable headers.");
			};
			Object.assign(response.headers, {
				set: fail,
				append: fail,
				delete: fail,
			});
			return response;
		},
	} as unknown as Fetcher;
}

describe("serveAsset", () => {
	it("returns static files through middleware that adds headers", async () => {
		const assets = immutableAssets();
		const app = new Hono().use(secureHeaders());
		app.notFound((c) => serveAsset(assets, c.req.raw));
		const response = await app.request("/static/style.css");
		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toBe("text/css");
		expect(response.headers.get("x-content-type-options")).toBe("nosniff");
		expect(await response.text()).toBe("body{}");
	});
});

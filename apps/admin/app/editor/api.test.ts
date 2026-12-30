import { afterEach, describe, expect, it, vi } from "vitest";
import { request } from "./api";

afterEach(() => vi.unstubAllGlobals());

describe("request", () => {
	it("tells the user to log in again when Access redirects the request", async () => {
		const fetch = vi.fn(async () => ({
			type: "opaqueredirect",
			ok: false,
			status: 0,
		}));
		vi.stubGlobal("fetch", fetch);
		await expect(request("/api/drafts")).rejects.toThrow(
			"ログインの有効期限が切れました",
		);
		expect(fetch).toHaveBeenCalledWith(
			"/api/drafts",
			expect.objectContaining({ redirect: "manual" }),
		);
	});

	it("returns the JSON body of a successful response", async () => {
		vi.stubGlobal(
			"fetch",
			async () => new Response(JSON.stringify({ ok: 1 }), { status: 200 }),
		);
		await expect(request("/api/x")).resolves.toEqual({ ok: 1 });
	});
});

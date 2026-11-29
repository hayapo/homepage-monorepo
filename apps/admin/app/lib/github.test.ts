import { afterEach, describe, expect, it, vi } from "vitest";
import { headCommit } from "./github";

describe("GitHub requests", () => {
	afterEach(() => vi.unstubAllGlobals());

	it("sends no authorization header without a token on the dev server", async () => {
		const fetch = vi.fn(async () => Response.json({ object: { sha: "abc" } }));
		vi.stubGlobal("fetch", fetch);
		expect(await headCommit({ repo: "o/r", token: "" })).toBe("abc");
		const init = fetch.mock.calls[0][1] as RequestInit;
		expect(init.headers).not.toHaveProperty("authorization");
	});
});

import { describe, expect, it } from "vitest";
import { seal, unseal } from "./crypto";

const key = "k".repeat(32);

describe("sealed cookies", () => {
	it("round-trips a value", async () => {
		expect(
			await unseal(key, "gh_write", await seal(key, "gh_write", "token")),
		).toBe("token");
	});

	it("rejects tampering, another purpose and another key", async () => {
		const sealed = await seal(key, "gh_write", "token");
		const [iv, data] = sealed.split(".");
		const flipped = `${iv}.${data.slice(0, -2)}${data.at(-2) === "A" ? "B" : "A"}${data.at(-1)}`;
		expect(await unseal(key, "gh_write", flipped)).toBeNull();
		expect(await unseal(key, "gh_oauth", sealed)).toBeNull();
		expect(await unseal("x".repeat(32), "gh_write", sealed)).toBeNull();
		expect(await unseal(key, "gh_write", "garbage")).toBeNull();
		expect(await unseal(key, "gh_write", undefined)).toBeNull();
	});

	it("refuses short keys", async () => {
		await expect(seal("short", "p", "v")).rejects.toThrow();
	});
});

import { type Env, Hono } from "hono";
import { sign } from "hono/jwt";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { requireAccess } from "./access";

const env = {
	ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com",
	ACCESS_AUD: "aud-tag",
	ACCESS_ALLOWED_EMAIL: "me@example.com",
};
const issuer = `https://${env.ACCESS_TEAM_DOMAIN}`;

let privateJwk: JsonWebKey;
let otherJwk: JsonWebKey;
let publicJwk: JsonWebKey;

async function keyPair() {
	const pair = (await crypto.subtle.generateKey(
		{
			name: "RSASSA-PKCS1-v1_5",
			modulusLength: 2048,
			publicExponent: new Uint8Array([1, 0, 1]),
			hash: "SHA-256",
		},
		true,
		["sign", "verify"],
	)) as CryptoKeyPair;
	return {
		privateKey: {
			...(await crypto.subtle.exportKey("jwk", pair.privateKey)),
			kid: "k1",
		},
		publicKey: {
			...(await crypto.subtle.exportKey("jwk", pair.publicKey)),
			kid: "k1",
			alg: "RS256",
		},
	};
}

beforeAll(async () => {
	const pair = await keyPair();
	privateJwk = pair.privateKey;
	publicJwk = pair.publicKey;
	otherJwk = (await keyPair()).privateKey;
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.unstubAllEnvs();
});

const app = new Hono<Env>()
	.use(requireAccess)
	.get("/", (c) => c.text(`ok ${c.get("email")}`));
app.notFound((c) => c.text("static file", 200));

async function request(
	claims: Record<string, unknown> | null,
	key = privateJwk,
	bindings: Record<string, string> = env,
) {
	vi.stubEnv("DEV", false);
	vi.stubGlobal(
		"fetch",
		async () => new Response(JSON.stringify({ keys: [publicJwk] })),
	);
	const now = Math.floor(Date.now() / 1000);
	const headers: Record<string, string> = {};
	if (claims) {
		const payload = {
			iss: issuer,
			aud: [env.ACCESS_AUD],
			email: env.ACCESS_ALLOWED_EMAIL,
			exp: now + 60,
			...claims,
		};
		for (const [k, v] of Object.entries(payload))
			if (v === undefined) delete (payload as Record<string, unknown>)[k];
		headers["cf-access-jwt-assertion"] = await sign(
			payload,
			key as never,
			"RS256",
		);
	}
	const response = await app.request("/", { headers }, bindings as never);
	return { status: response.status, text: await response.text() };
}

describe("Access JWT check", () => {
	it("lets the allowed user through", async () => {
		expect(await request({})).toEqual({
			status: 200,
			text: "ok me@example.com",
		});
	});

	it.each([
		["no token", null, undefined],
		["forged signature", {}, "other"],
		["other Access app", { aud: ["someone-else"] }, undefined],
		["other team", { iss: "https://evil.cloudflareaccess.com" }, undefined],
		["other email", { email: "evil@example.com" }, undefined],
		["expired", { exp: Math.floor(Date.now() / 1000) - 10 }, undefined],
		["no expiry", { exp: undefined }, undefined],
	])("answers 404 for %s", async (_name, claims, key) => {
		expect(
			(await request(claims, key === "other" ? otherJwk : privateJwk)).status,
		).toBe(404);
	});

	it("does not fall through to the not-found handler (static files) when denied", async () => {
		expect(await request(null)).toEqual({ status: 404, text: "Not Found" });
	});

	it("fails closed when the Access settings are missing", async () => {
		expect(
			(await request({}, privateJwk, { ...env, ACCESS_AUD: "" })).status,
		).toBe(404);
	});
});

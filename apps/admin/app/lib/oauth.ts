import { type Env, Hono, type MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { codeChallenge, randomToken, seal, unseal } from "./crypto";

const STATE_COOKIE = "gh_oauth";
const TOKEN_COOKIE = "gh_write";
const cookieBase = { httpOnly: true, secure: true } as const;

export type GitHubEnv = {
	Bindings: Env["Bindings"];
	Variables: Env["Variables"] & { githubToken: string };
};

const redirectUri = (url: string) =>
	`${new URL(url).origin}/auth/github/callback`;

function finish(ok: boolean, error = ""): string {
	const message = JSON.stringify({ type: "github-auth", ok, error });
	return `<!doctype html><meta charset="utf-8"><p>${ok ? "認証しました。" : "認証に失敗しました。"}このウィンドウは閉じてかまいません。</p><script>new BroadcastChannel("github-auth").postMessage(${message});window.close();</script>`;
}

export async function revokeToken(
	clientId: string,
	clientSecret: string,
	token: string,
): Promise<void> {
	await fetch(`https://api.github.com/applications/${clientId}/token`, {
		method: "DELETE",
		headers: {
			accept: "application/vnd.github+json",
			authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
			"content-type": "application/json",
			"user-agent": "hayapo-blog-admin",
		},
		body: JSON.stringify({ access_token: token }),
	});
}

export const oauth = new Hono<Env>()
	.get("/start", async (c) => {
		const state = randomToken();
		const verifier = randomToken(48);
		setCookie(
			c,
			STATE_COOKIE,
			await seal(c.env.COOKIE_KEY, STATE_COOKIE, `${state}.${verifier}`),
			{ ...cookieBase, sameSite: "Lax", path: "/auth/github", maxAge: 600 },
		);
		const url = new URL("https://github.com/login/oauth/authorize");
		url.search = new URLSearchParams({
			client_id: c.env.GITHUB_APP_CLIENT_ID,
			redirect_uri: redirectUri(c.req.url),
			state,
			code_challenge: await codeChallenge(verifier),
			code_challenge_method: "S256",
			prompt: "select_account",
		}).toString();
		return c.redirect(url.toString());
	})
	.get("/callback", async (c) => {
		const saved = await unseal(
			c.env.COOKIE_KEY,
			STATE_COOKIE,
			getCookie(c, STATE_COOKIE),
		);
		deleteCookie(c, STATE_COOKIE, { path: "/auth/github" });
		const [state, verifier] = saved?.split(".") ?? [];
		const code = c.req.query("code");
		if (!state || !verifier || !code || c.req.query("state") !== state)
			return c.html(finish(false, "state が一致しません"), 400);

		const exchange = await fetch(
			"https://github.com/login/oauth/access_token",
			{
				method: "POST",
				headers: {
					accept: "application/json",
					"content-type": "application/json",
				},
				body: JSON.stringify({
					client_id: c.env.GITHUB_APP_CLIENT_ID,
					client_secret: c.env.GITHUB_APP_CLIENT_SECRET,
					code,
					redirect_uri: redirectUri(c.req.url),
					code_verifier: verifier,
				}),
			},
		);
		const { access_token: token } = (await exchange.json()) as {
			access_token?: string;
		};
		if (!token)
			return c.html(finish(false, "トークンを取得できませんでした"), 400);

		const revoke = () =>
			revokeToken(
				c.env.GITHUB_APP_CLIENT_ID,
				c.env.GITHUB_APP_CLIENT_SECRET,
				token,
			).catch(() => {});
		try {
			const user = await fetch("https://api.github.com/user", {
				headers: {
					authorization: `Bearer ${token}`,
					"user-agent": "hayapo-blog-admin",
				},
			});
			const { login } = (await user.json()) as { login?: string };
			if (login?.toLowerCase() !== c.env.ALLOWED_GITHUB_LOGIN.toLowerCase()) {
				await revoke();
				return c.html(
					finish(false, "許可されていない GitHub アカウントです"),
					403,
				);
			}
			setCookie(
				c,
				TOKEN_COOKIE,
				await seal(c.env.COOKIE_KEY, TOKEN_COOKIE, token),
				{
					...cookieBase,
					sameSite: "Strict",
					path: "/api/gh",
					maxAge: 120,
				},
			);
			return c.html(finish(true));
		} catch {
			await revoke();
			return c.html(
				finish(false, "GitHub アカウントを確認できませんでした"),
				500,
			);
		}
	});

export const useGitHubToken: MiddlewareHandler<GitHubEnv> = async (c, next) => {
	const token = await unseal(
		c.env.COOKIE_KEY,
		TOKEN_COOKIE,
		getCookie(c, TOKEN_COOKIE),
	);
	deleteCookie(c, TOKEN_COOKIE, { path: "/api/gh", secure: true });
	if (!token) {
		c.res = c.json({ error: "GitHub の認証が必要です" }, 401);
		return;
	}
	c.set("githubToken", token);
	try {
		await next();
	} finally {
		await revokeToken(
			c.env.GITHUB_APP_CLIENT_ID,
			c.env.GITHUB_APP_CLIENT_SECRET,
			token,
		).catch(() => {});
	}
};

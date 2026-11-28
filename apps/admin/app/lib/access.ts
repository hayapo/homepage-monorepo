import type { Env, MiddlewareHandler } from "hono";
import { verifyWithJwks } from "hono/jwt";

export const requireAccess: MiddlewareHandler<Env> = async (c, next) => {
	const deny = () => c.text("Not Found", 404);
	if (import.meta.env.DEV) {
		c.set("email", "dev@localhost");
		return next();
	}
	const { ACCESS_TEAM_DOMAIN, ACCESS_AUD, ACCESS_ALLOWED_EMAIL } = c.env;
	const token = c.req.header("cf-access-jwt-assertion");
	if (!ACCESS_TEAM_DOMAIN || !ACCESS_AUD || !ACCESS_ALLOWED_EMAIL || !token)
		return deny();
	const issuer = `https://${ACCESS_TEAM_DOMAIN}`;
	try {
		const payload = await verifyWithJwks(
			token,
			{
				jwks_uri: `${issuer}/cdn-cgi/access/certs`,
				allowedAlgorithms: ["RS256"],
				verification: { iss: issuer, aud: ACCESS_AUD },
			},
			{ cf: { cacheTtl: 300, cacheEverything: true } } as RequestInit,
		);
		if (typeof payload.exp !== "number") return deny();
		const email = typeof payload.email === "string" ? payload.email : "";
		if (email.toLowerCase() !== ACCESS_ALLOWED_EMAIL.toLowerCase())
			return deny();
		c.set("email", email);
	} catch {
		return deny();
	}
	return next();
};

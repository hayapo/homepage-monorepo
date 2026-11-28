const encoder = new TextEncoder();

export function base64(bytes: Uint8Array): string {
	let binary = "";
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary);
}

export function base64url(bytes: Uint8Array): string {
	return base64(bytes)
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/, "");
}

function fromBase64url(text: string): Uint8Array<ArrayBuffer> {
	const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
	return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

export function randomToken(bytes = 32): string {
	return base64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function codeChallenge(verifier: string): Promise<string> {
	const digest = await crypto.subtle.digest(
		"SHA-256",
		encoder.encode(verifier),
	);
	return base64url(new Uint8Array(digest));
}

async function aesKey(secret: string): Promise<CryptoKey> {
	if (secret.length < 32)
		throw new Error("COOKIE_KEY must be at least 32 characters");
	const raw = await crypto.subtle.digest("SHA-256", encoder.encode(secret));
	return crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
		"encrypt",
		"decrypt",
	]);
}

export async function seal(
	secret: string,
	purpose: string,
	plain: string,
): Promise<string> {
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const sealed = await crypto.subtle.encrypt(
		{ name: "AES-GCM", iv, additionalData: encoder.encode(purpose) },
		await aesKey(secret),
		encoder.encode(plain),
	);
	return `${base64url(iv)}.${base64url(new Uint8Array(sealed))}`;
}

export async function unseal(
	secret: string,
	purpose: string,
	value: string | undefined,
): Promise<string | null> {
	if (!value) return null;
	const [iv, data] = value.split(".");
	if (!iv || !data) return null;
	try {
		const plain = await crypto.subtle.decrypt(
			{
				name: "AES-GCM",
				iv: fromBase64url(iv),
				additionalData: encoder.encode(purpose),
			},
			await aesKey(secret),
			fromBase64url(data),
		);
		return new TextDecoder().decode(plain);
	} catch {
		return null;
	}
}

export async function request<T>(
	path: string,
	init: RequestInit & { json?: unknown } = {},
): Promise<T> {
	const { json, ...rest } = init;
	const response = await fetch(path, {
		...rest,
		headers:
			json === undefined
				? rest.headers
				: { "content-type": "application/json" },
		body: json === undefined ? rest.body : JSON.stringify(json),
	});
	if (!response.ok) {
		const body = (await response.json().catch(() => ({}))) as {
			error?: string;
		};
		throw new Error(body.error ?? `エラーが起きました (${response.status})`);
	}
	return (response.status === 204 ? undefined : await response.json()) as T;
}

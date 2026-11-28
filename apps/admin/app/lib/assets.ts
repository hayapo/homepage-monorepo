export async function serveAsset(assets: Fetcher, request: Request) {
	const asset = await assets.fetch(request);
	return new Response(asset.body, asset);
}

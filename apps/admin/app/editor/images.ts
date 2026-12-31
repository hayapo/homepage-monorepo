export async function toUploadImage(
	file: File,
): Promise<{ name: string; blob: Blob }> {
	const base =
		file.name
			.replace(/\.[^.]+$/, "")
			.toLowerCase()
			.replace(/[^a-z0-9_-]+/g, "-")
			.replace(/^-+|-+$/g, "") || `image-${Date.now()}`;
	if (file.type === "image/svg+xml") return { name: `${base}.svg`, blob: file };
	const bitmap = await createImageBitmap(file);
	const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
	const context = canvas.getContext("2d");
	if (!context) throw new Error("画像を変換できませんでした");
	context.drawImage(bitmap, 0, 0);
	bitmap.close();
	const blob = await canvas.convertToBlob({
		type: "image/webp",
		quality: 0.85,
	});
	const ext = { "image/webp": "webp", "image/png": "png" }[blob.type];
	if (!ext) throw new Error("画像を変換できませんでした");
	return { name: `${base}.${ext}`, blob };
}

export function uniqueName(name: string, taken: Set<string>): string {
	if (!taken.has(name)) return name;
	const dot = name.lastIndexOf(".");
	for (let i = 2; ; i++) {
		const candidate = `${name.slice(0, dot)}-${i}${name.slice(dot)}`;
		if (!taken.has(candidate)) return candidate;
	}
}

export const blobToDataUrl = (blob: Blob): Promise<string> =>
	new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result));
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(blob);
	});

import { afterEach, describe, expect, it, vi } from "vitest";
import { toUploadImage } from "./images";

function stubCanvas(type: string) {
	vi.stubGlobal("createImageBitmap", async () => ({
		width: 1,
		height: 1,
		close() {},
	}));
	vi.stubGlobal(
		"OffscreenCanvas",
		class {
			getContext() {
				return { drawImage() {} };
			}
			async convertToBlob() {
				return new Blob(["x"], { type });
			}
		},
	);
}

afterEach(() => vi.unstubAllGlobals());

describe("toUploadImage", () => {
	it("names the image after the format the browser actually produced", async () => {
		stubCanvas("image/png");
		const converted = await toUploadImage(
			new File(["x"], "Shot 1.PNG", { type: "image/png" }),
		);
		expect(converted.name).toBe("shot-1.png");
		expect(converted.blob.type).toBe("image/png");
	});

	it("uses .webp when the browser produced WebP", async () => {
		stubCanvas("image/webp");
		const converted = await toUploadImage(
			new File(["x"], "photo.jpg", { type: "image/jpeg" }),
		);
		expect(converted.name).toBe("photo.webp");
	});

	it("rejects other output formats", async () => {
		stubCanvas("image/jpeg");
		await expect(
			toUploadImage(new File(["x"], "a.png", { type: "image/png" })),
		).rejects.toThrow("画像を変換できませんでした");
	});

	it("keeps SVG files as they are", async () => {
		const file = new File(["<svg/>"], "Logo.svg", { type: "image/svg+xml" });
		const converted = await toUploadImage(file);
		expect(converted.name).toBe("logo.svg");
		expect(converted.blob).toBe(file);
	});
});

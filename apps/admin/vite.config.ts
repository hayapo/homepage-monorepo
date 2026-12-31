import { createRequire } from "node:module";
import build from "@hono/vite-build/cloudflare-workers";
import adapter from "@hono/vite-dev-server/cloudflare";
import tailwindcss from "@tailwindcss/vite";
import honox from "honox/vite";
import { defineConfig, type Plugin } from "vite";

function domFreeEntityDecoder(): Plugin {
	return {
		name: "dom-free-entity-decoder",
		enforce: "pre",
		resolveId(id, importer) {
			if (id !== "decode-named-character-reference" || !importer) return;
			return createRequire(importer).resolve(id);
		},
	};
}

export default defineConfig({
	server: {
		port: 5175,
		strictPort: true,
		allowedHosts: ["dev-admin.hayapo.dev"],
	},
	optimizeDeps: { rolldownOptions: { plugins: [domFreeEntityDecoder()] } },
	worker: { plugins: () => [domFreeEntityDecoder()] },
	build: {
		rollupOptions: {
			output: {
				entryFileNames: "static/[name].js",
				assetFileNames: (assetInfo) =>
					assetInfo.name === "style.css"
						? "static/style.css"
						: "static/[name]-[hash][extname]",
			},
		},
	},
	plugins: [
		honox({
			devServer: { adapter },
			client: { input: ["/app/client.ts", "/app/style.css"] },
		}),
		tailwindcss(),
		build(),
	],
});

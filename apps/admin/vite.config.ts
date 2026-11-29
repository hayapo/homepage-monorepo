import build from "@hono/vite-build/cloudflare-workers";
import adapter from "@hono/vite-dev-server/cloudflare";
import tailwindcss from "@tailwindcss/vite";
import honox from "honox/vite";
import { defineConfig } from "vite";

export default defineConfig({
	// スマホから Cloudflare Tunnel 越しに開くときのホスト名（ルートの cloudflared.yml）
	server: {
		port: 5175,
		strictPort: true,
		allowedHosts: ["dev-admin.hayapo.dev"],
	},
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

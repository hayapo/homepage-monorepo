import build from "@hono/vite-build/cloudflare-workers";
import adapter from "@hono/vite-dev-server/cloudflare";
import tailwindcss from "@tailwindcss/vite";
import honox, { devServerDefaultOptions } from "honox/vite";
import { defineConfig } from "vite";

export default defineConfig({
	server: {
		port: 5173,
		strictPort: true,
		allowedHosts: ["dev.hayapo.dev"],
		proxy: { "/blog": { target: "http://localhost:5174", ws: true } },
	},
	plugins: [
		honox({
			devServer: {
				adapter,
				exclude: [...devServerDefaultOptions.exclude, /^\/blog(?:\/|$)/],
			},
			client: { input: ["/app/client.ts", "/app/style.css"] },
		}),
		tailwindcss(),
		build(),
	],
});

import build from "@hono/vite-build/cloudflare-workers";
import adapter from "@hono/vite-dev-server/cloudflare";
import tailwindcss from "@tailwindcss/vite";
import honox from "honox/vite";
import { defineConfig } from "vite";

export default defineConfig({
	server: {
		port: 5173,
		strictPort: true,
		// スマホから Cloudflare Tunnel 越しに開くときのホスト名（ルートの cloudflared.yml）
		allowedHosts: ["dev.hayapo.dev"],
		// 本番と同じく /blog をブログに振り分ける。HMR の WebSocket も通す
		proxy: { "/blog": { target: "http://localhost:5174", ws: true } },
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

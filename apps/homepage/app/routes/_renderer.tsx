import { jsxRenderer } from "hono/jsx-renderer";
import { Link, Script } from "honox/server";
import { Header } from "../components/Header";

// ブログの initTheme.ts と同じ処理。描画前に dark クラスを付けてちらつきを防ぐ
const initTheme = `const m=matchMedia("(prefers-color-scheme: dark)");const a=()=>document.documentElement.classList.toggle("dark",m.matches);a();m.addEventListener("change",a);`;

const description = "hayapo のホームページ";

export default jsxRenderer(({ children }) => {
	return (
		<html lang="ja">
			<head>
				<meta charset="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1.0" />
				<title>hayapo.dev</title>
				<meta name="author" content="hayapo" />
				<meta name="description" content={description} />
				<meta property="og:title" content="hayapo.dev" />
				<meta property="og:description" content={description} />
				<meta property="og:url" content="https://hayapo.dev/" />
				<meta property="og:type" content="website" />
				<meta property="og:site_name" content="hayapo.dev" />
				<meta
					property="og:image"
					content="https://hayapo.dev/profile_square.webp"
				/>
				<meta name="twitter:card" content="summary" />
				<link rel="icon" type="image/webp" href="/favicon.webp" />
				<script dangerouslySetInnerHTML={{ __html: initTheme }} />
				<Link href="/app/style.css" rel="stylesheet" />
				<Script src="/app/client.ts" async />
			</head>
			<body class="flex min-h-svh flex-col bg-background font-mono text-primary">
				<Header />
				<main class="page-grid min-w-0 flex-1">
					<div class="col-[content]">{children}</div>
				</main>
				<footer class="page-grid mt-6 py-2 text-secondary">
					<p class="col-[content]">© {new Date().getFullYear()} hayapo</p>
				</footer>
			</body>
		</html>
	);
});

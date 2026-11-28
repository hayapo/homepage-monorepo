import { jsxRenderer } from "hono/jsx-renderer";
import { Link, Script } from "honox/server";
import { Header } from "../components/Header";

// ブログの initTheme.ts と同じ処理。描画前に dark クラスを付けてちらつきを防ぐ
const initTheme = `const m=matchMedia("(prefers-color-scheme: dark)");const a=()=>document.documentElement.classList.toggle("dark",m.matches);a();m.addEventListener("change",a);`;

export default jsxRenderer(({ children }) => {
	return (
		<html lang="ja">
			<head>
				<meta charset="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1.0" />
				<title>hayapo.dev</title>
				<meta name="author" content="hayapo" />
				<link rel="icon" type="image/png" href="/favicon.png" />
				<script dangerouslySetInnerHTML={{ __html: initTheme }} />
				<Link href="/app/style.css" rel="stylesheet" />
				<Script src="/app/client.ts" async />
			</head>
			<body class="flex min-h-svh flex-col bg-background font-mono text-primary">
				<Header />
				<main class="page-grid min-w-0 flex-1">
					<div class="col-[content]">{children}</div>
				</main>
				<footer class="page-grid py-2 text-secondary">
					<p class="col-[content] border-t border-gray-6 pt-2">
						© {new Date().getFullYear()} hayapo
					</p>
				</footer>
			</body>
		</html>
	);
});

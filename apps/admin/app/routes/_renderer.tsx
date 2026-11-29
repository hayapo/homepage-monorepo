import { jsxRenderer } from "hono/jsx-renderer";
import { Link, Script } from "honox/server";

const initTheme = `const m=matchMedia("(prefers-color-scheme: dark)");const a=()=>document.documentElement.classList.toggle("dark",m.matches);a();m.addEventListener("change",a);`;

export default jsxRenderer(({ children, title }) => (
	<html lang="ja">
		<head>
			<meta charset="utf-8" />
			<meta name="viewport" content="width=device-width, initial-scale=1.0" />
			<meta name="robots" content="noindex, nofollow" />
			<title>{title ? `${title} | admin` : "admin | hayapo.dev"}</title>
			<link rel="icon" type="image/webp" href="/favicon.webp" />
			<script dangerouslySetInnerHTML={{ __html: initTheme }} />
			{/* 公開時に描く OG 画像の、和文も等幅のフォント */}
			<link
				rel="stylesheet"
				href="https://fonts.googleapis.com/css2?family=M+PLUS+1+Code:wght@700&display=swap"
			/>
			<Link href="/app/style.css" rel="stylesheet" />
			<Script src="/app/client.ts" async />
		</head>
		<body class="min-h-svh bg-background font-mono text-primary">
			<header class="page-grid border-b border-gray-6 py-3">
				<nav class="col-[content] flex items-center gap-4">
					<a href="/" class="font-semibold">
						hayapo.dev admin
					</a>
					<a href="/drafts/new" class="admin-button">
						新規作成
					</a>
				</nav>
			</header>
			<main class="page-grid min-w-0 py-4">
				<div class="col-[content] min-w-0">{children}</div>
			</main>
		</body>
	</html>
));

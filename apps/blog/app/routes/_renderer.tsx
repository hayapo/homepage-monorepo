import { Style } from "hono/css";
import { raw } from "hono/html";
import { jsxRenderer } from "hono/jsx-renderer";
import { HasIslands, Link, Script } from "honox/server";
import { Footer } from "../components/Footer/Footer";
import { Header } from "../Header/Header";
import { absoluteUrl, blogUrl } from "../lib/url";

const SITE_NAME = "hayapo.dev/blog";
const SITE_DESCRIPTION = "hayapo のブログ";

export default jsxRenderer(({ children, title, description, image }, c) => {
	const pageDescription = description ?? SITE_DESCRIPTION;
	return (
		<html lang="ja">
			<head>
				<meta charset="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1.0" />
				<title>{title ? `${title} | ${SITE_NAME}` : SITE_NAME}</title>
				<meta name="author" content="hayapo" />
				<meta name="description" content={pageDescription} />
				<meta property="og:title" content={title ?? SITE_NAME} />
				<meta property="og:description" content={pageDescription} />
				<meta property="og:url" content={absoluteUrl(c.req.path)} />
				<meta property="og:type" content={title ? "article" : "website"} />
				<meta property="og:site_name" content={SITE_NAME} />
				{/* 記事は管理画面で作った og.png を大きく、ほかのページはホームページのプロフィール画像を小さく出す */}
				<meta
					property="og:image"
					content={
						image
							? absoluteUrl(image)
							: "https://hayapo.dev/profile_square.webp"
					}
				/>
				<meta
					name="twitter:card"
					content={image ? "summary_large_image" : "summary"}
				/>
				<link rel="icon" type="image/webp" href={blogUrl("/favicon.webp")} />
				{/* 遷移アニメーションの対象（タイトルと公開日）が解析されるまで描画を待つ */}
				{c.req.path.startsWith(blogUrl("/entries/")) &&
					// hono/jsx の <link> は blocking 属性を取り除くので、生の HTML で出す
					raw('<link rel="expect" href="#entry-meta" blocking="render">')}
				<script
					src={blogUrl(
						import.meta.env.PROD ? "/static/initTheme.js" : "/app/initTheme.ts",
					)}
				/>
				{import.meta.env.PROD ? (
					<HasIslands>
						<Script src={blogUrl("/static/client.js")} async />
					</HasIslands>
				) : (
					<Script src={blogUrl("/app/client.ts")} async />
				)}
				<Style />
				<Link
					href={
						import.meta.env.PROD
							? "/app/styles/index.css"
							: blogUrl("/app/styles/index.css")
					}
					rel="stylesheet"
				/>
			</head>

			<body class="flex min-h-svh flex-col bg-background text-primary font-mono">
				<Header />
				<main class="min-w-0 flex-1">{children}</main>
				<Footer />
			</body>
		</html>
	);
});

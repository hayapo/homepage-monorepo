import type { Child } from "hono/jsx";
import { useRequestContext } from "hono/jsx-renderer";
import { blogUrl, homeUrl } from "../lib/url";

/** リンクの真下に、ホバー（キーボードではフォーカス）でエディターの補完ウィンドウ風に行き先を出す */
const WithCompletion = ({
	id,
	kind,
	href,
	label,
	description,
	children,
}: {
	id: string;
	/** 補完候補の種類アイコン（関数は ƒ、モジュールは {}） */
	kind: string;
	href: string;
	label: string;
	description: string;
	children: Child;
}) => (
	<span class="group relative inline-block">
		{children}
		{/* top-full で密着させ、マウスを候補へ動かしても消えないようにする。隙間は pt-1 で作る */}
		<span
			id={id}
			class="invisible absolute top-full left-0 z-10 pt-0.5 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
		>
			<span class="block min-w-64 overflow-hidden rounded-sm border border-gray-6 bg-background text-sm font-normal shadow-md">
				{/* 見出しのリンクと同じ行き先なので、Tab の移動先には加えない */}
				<a
					href={href}
					tabIndex={-1}
					class="flex items-center gap-3 bg-green-4 px-3 py-1 text-green-12"
				>
					<span class="w-5 text-center text-green-11" aria-hidden="true">
						{kind}
					</span>
					<span>{label}</span>
					<span class="ml-auto text-secondary">{description}</span>
				</a>
			</span>
		</span>
	</span>
);

export const Header = () => {
	const titleClass =
		"text-(length:--header-font-size) font-(--header-font-weight) font-mono";
	// hayapo.dev の部分だけをホームページへのリンクにし、ホバーでその部分をハイライトする
	const homeLink = (
		<WithCompletion
			id="header-home-tip"
			kind="{}"
			href={homeUrl}
			label="hayapo.dev"
			description="ホームページ"
		>
			<a
				href={homeUrl}
				aria-describedby="header-home-tip"
				class="rounded-sm transition-colors hover:bg-green-4 hover:text-green-12 focus-visible:bg-green-4 focus-visible:text-green-12"
			>
				hayapo.dev
			</a>
		</WithCompletion>
	);
	const c = useRequestContext();
	const isHome =
		c.req.path.replace(/\/$/, "") === blogUrl("/").replace(/\/$/, "");
	return (
		<header class="page-grid h-(--header-height) bg-background">
			<div class="col-[content] flex h-full items-center justify-between">
				{isHome ? (
					<h1 class={titleClass}>
						{homeLink}
						.blog()
					</h1>
				) : (
					<div class={titleClass}>
						{homeLink}
						<WithCompletion
							id="header-blog-tip"
							kind="ƒ"
							href={blogUrl("/")}
							label="blog()"
							description="記事一覧"
						>
							<a
								href={blogUrl("/")}
								aria-describedby="header-blog-tip"
								class="relative inline-block rounded-sm md:after:absolute md:after:inset-x-0 md:after:bottom-0 md:after:h-0.5 md:after:origin-left md:after:scale-x-0 md:after:bg-green-6 md:after:transition-transform md:after:duration-300 md:hover:after:scale-x-100"
							>
								.blog()
							</a>
						</WithCompletion>
					</div>
				)}
			</div>
		</header>
	);
};

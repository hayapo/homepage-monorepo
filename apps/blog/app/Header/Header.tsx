import { useRequestContext } from "hono/jsx-renderer";
import { blogUrl, homeUrl } from "../lib/url";

/** 補完ウィンドウに出す移動先 */
const pages = [
	{ name: "~/", description: "home", url: homeUrl },
	{ name: "~/blog/", description: "blog", url: blogUrl("/") },
];

/** ホバー（タップ・キーボードではフォーカス）で、シェルの補完のように移動先の候補を出す。ホームページのヘッダーと形をそろえる */
const CdPrompt = () => (
	<div class="group relative">
		<button
			type="button"
			aria-haspopup="true"
			aria-label="移動先の一覧"
			class="rounded-sm border border-gray-6 px-2 py-0.5 text-secondary transition-colors hover:border-green-8 hover:bg-green-4 hover:text-green-12 focus-visible:border-green-8 focus-visible:bg-green-4 focus-visible:text-green-12"
		>
			<span aria-hidden="true">
				~/blog <span class="text-green-11">$</span> cd{" "}
				<span class="motion-safe:animate-pulse">▌</span>
			</span>
		</button>
		{/* top-full で密着させ、マウスを候補へ動かしても消えないようにする */}
		<div class="invisible absolute top-full right-0 z-10 pt-0.5 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
			<ul class="min-w-48 overflow-hidden rounded-sm border border-gray-6 bg-background text-sm shadow-md">
				{pages.map((page, i) => (
					<li>
						<a
							href={page.url}
							class={`flex items-center gap-3 px-3 py-1 hover:bg-green-4 hover:text-green-12 focus-visible:bg-green-4 focus-visible:text-green-12 ${i === 0 ? "bg-green-4 text-green-12" : ""}`}
						>
							<span>{page.name}</span>
							<span class="ml-auto text-secondary">{page.description}</span>
						</a>
					</li>
				))}
			</ul>
		</div>
	</div>
);

export const Header = () => {
	const titleClass =
		"text-(length:--header-font-size) font-(--header-font-weight) font-mono";
	// hayapo.dev の部分だけをホームページへのリンクにし、ホバーでその部分をハイライトする
	const homeLink = (
		<a
			href={homeUrl}
			class="rounded-sm transition-colors hover:bg-green-4 hover:text-green-12 focus-visible:bg-green-4 focus-visible:text-green-12"
		>
			hayapo.dev
		</a>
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
						<a
							href={blogUrl("/")}
							class="relative inline-block rounded-sm md:after:absolute md:after:inset-x-0 md:after:bottom-0 md:after:h-0.5 md:after:origin-left md:after:scale-x-0 md:after:bg-green-6 md:after:transition-transform md:after:duration-300 md:hover:after:scale-x-100"
						>
							.blog()
						</a>
					</div>
				)}
				<CdPrompt />
			</div>
		</header>
	);
};

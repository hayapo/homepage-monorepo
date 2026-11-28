import type { Child } from "hono/jsx";
import type { Category } from "./category";

type Props = {
	id: string;
	title: string;
	description?: string;
	category: Category;
	categoryHref: string;
	publishedAt: string;
	updatedAt?: string;
	toc?: Child;
	children: Child;
};

export function Article({
	id,
	title,
	description,
	category,
	categoryHref,
	publishedAt,
	updatedAt,
	toc,
	children,
}: Props) {
	return (
		<div className="page-grid pt-4">
			<div className="hidden md:block md:col-[side] md:row-start-1 md:self-start md:sticky md:top-[calc(var(--header-height)+1rem)]">
				{toc}
			</div>
			<article
				className="col-[content] row-start-1 flex min-w-0 flex-col gap-6 pb-8"
				itemscope
				itemtype="https://schema.org/BlogPosting"
			>
				<header className="flex flex-col gap-4">
					<a
						href={categoryHref}
						rel="tag"
						style={{
							viewTransitionName: `category-${category}`,
							viewTransitionClass: "entry-meta",
						}}
						className="w-fit px-2 py-0.5 text-sm bg-green-4 text-green-12 hover:bg-green-5"
					>
						category: {category}
					</a>
					<h1
						className="w-fit wrap-anywhere text-[clamp(1.125rem,0.943rem+0.91vw,1.625rem)] font-semibold"
						itemprop="headline"
						style={{
							viewTransitionName: `entry-title-${id}`,
							viewTransitionClass: "entry-meta",
						}}
					>
						{title}
					</h1>
					{description && (
						<p itemprop="description" className="text-secondary">
							{description}
						</p>
					)}
					<div
						id="entry-meta"
						className="flex flex-col items-start gap-2 font-mono text-secondary"
					>
						<div className="flex flex-wrap items-center gap-x-4 gap-y-1">
							<span>
								published:{" "}
								<time
									className="italic"
									itemprop="datePublished"
									style={{
										viewTransitionName: `entry-date-${id}`,
										viewTransitionClass: "entry-meta",
									}}
									dateTime={publishedAt}
								>
									{publishedAt}
								</time>
							</span>
							{updatedAt && (
								<span className="text-sm">
									updated:{" "}
									<time
										className="italic"
										itemprop="dateModified"
										dateTime={updatedAt}
									>
										{updatedAt}
									</time>
								</span>
							)}
						</div>
					</div>
				</header>
				<div className="article">{children}</div>
			</article>
		</div>
	);
}

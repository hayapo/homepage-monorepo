import { ssgParams } from "hono/ssg";
import { createRoute } from "honox/factory";
import ContentTree from "../../../islands/ContentTree";
import { getAllEntries, getEntryByEntryName } from "../../../lib/entries";
import { blogUrl } from "../../../lib/url";

export default createRoute(
	ssgParams(() =>
		getAllEntries().map((entry) => ({
			slug: entry.id,
		})),
	),
	async (c) => {
		const slug = c.req.param("slug");
		if (!slug) return c.notFound();
		const entry = getEntryByEntryName(slug);
		if (!entry) return c.notFound();

		return c.render(
			<div className="page-grid pt-4">
				<div className="hidden md:block md:col-[side] md:row-start-1 md:self-start md:sticky md:top-[calc(var(--header-height)+1rem)]">
					<ContentTree headings={entry.headings} />
				</div>
				<article
					className="col-[content] row-start-1 flex min-w-0 flex-col gap-6 pb-8"
					itemscope
					itemtype="https://schema.org/BlogPosting"
				>
					<header className="flex flex-col gap-4">
						<a
							href={blogUrl(`/categories/${entry.frontmatter.category}/`)}
							rel="tag"
							style={{
								viewTransitionName: `category-${entry.frontmatter.category}`,
								viewTransitionClass: "entry-meta",
							}}
							className="w-fit px-2 py-0.5 text-sm bg-green-4 text-green-12 hover:bg-green-5"
						>
							category: {entry.frontmatter.category}
						</a>
						<h1
							className="w-fit wrap-anywhere text-[clamp(1.125rem,0.943rem+0.91vw,1.625rem)] font-semibold"
							itemprop="headline"
							style={{
								viewTransitionName: `entry-title-${entry.id}`,
								viewTransitionClass: "entry-meta",
							}}
						>
							{entry.frontmatter.title}
						</h1>
						{entry.frontmatter.description && (
							<p itemprop="description" className="text-secondary">
								{entry.frontmatter.description}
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
											viewTransitionName: `entry-date-${entry.id}`,
											viewTransitionClass: "entry-meta",
										}}
										dateTime={entry.frontmatter.publishedAt}
									>
										{entry.frontmatter.publishedAt}
									</time>
								</span>
								{entry.frontmatter.updatedAt && (
									<span className="text-sm">
										updated:{" "}
										<time
											className="italic"
											itemprop="dateModified"
											dateTime={entry.frontmatter.updatedAt}
										>
											{entry.frontmatter.updatedAt}
										</time>
									</span>
								)}
							</div>
						</div>
					</header>
					<div className="article">{entry.Component({})}</div>
				</article>
			</div>,
		);
	},
);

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
			<div className="relative grid w-full grid-cols-1 gap-4 md:grid-cols-12 md:gap-0">
				<div className="ml-8 hidden md:block md:col-span-3 md:col-start-1 md:top-(--header-height) md:sticky md:self-start">
					<ContentTree headings={entry.headings} />
				</div>
				<div className="flex flex-col gap-4 w-full mx-auto md:max-w-2xl md:mx-0 md:col-start-5 md:col-end-13">
					<a
						href={blogUrl("/")}
						className="mb-2 w-fit text-sm text-secondary hover:text-hover"
					>
						‹ 記事一覧へ
					</a>
					<article className="article min-w-0 pb-8">
						<div className="flex flex-wrap items-baseline gap-2 text-secondary font-mono">
							<time className="italic text-[1.1em]">
								{entry.frontmatter.publishedAt}
							</time>
							{entry.frontmatter.updatedAt && (
								<time
									className="text-sm"
									dateTime={entry.frontmatter.updatedAt}
								>
									updated: {entry.frontmatter.updatedAt}
								</time>
							)}
						</div>
						<h1>{entry.frontmatter.title}</h1>
						{entry.Component({})}
					</article>
				</div>
			</div>,
		);
	},
);

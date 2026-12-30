import { Article } from "@repo/blog-content/Article";
import { ssgParams } from "hono/ssg";
import { createRoute } from "honox/factory";
import ContentTree from "../../../islands/ContentTree";
import Mermaid from "../../../islands/Mermaid";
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
			<Article
				id={entry.id}
				title={entry.frontmatter.title}
				description={entry.frontmatter.description}
				category={entry.frontmatter.category}
				categoryHref={blogUrl(`/categories/${entry.frontmatter.category}/`)}
				publishedAt={entry.frontmatter.publishedAt}
				updatedAt={entry.frontmatter.updatedAt}
				toc={<ContentTree headings={entry.headings} />}
			>
				{entry.Component({})}
				<Mermaid />
			</Article>,
			{
				title: entry.frontmatter.title,
				description: entry.frontmatter.description,
				image: blogUrl(`/entries/${entry.id}/og.png`),
			},
		);
	},
);

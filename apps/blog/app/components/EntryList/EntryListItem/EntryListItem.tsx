import type { Entry } from "../../../lib/entries";
import { blogUrl } from "../../../lib/url";

type Props = {
	entry: Entry;
};

export async function EntryListItem({ entry }: Props) {
	return (
		<section
			id={entry.id}
			className="relative flex flex-col items-start gap-0.5 py-1 md:py-2 md:flex-row md:items-center md:border-none md:bg-inherit md:gap-2 md:rounded-none transition-opacity md:group-has-[a:hover]/list:not-has-[a:hover]:opacity-40"
		>
			<time
				style={{
					viewTransitionName: `entry-date-${entry.id}`,
					viewTransitionClass: "entry-meta",
				}}
				className="text-[0.75em] leading-tight md:text-[0.9em] md:leading-normal italic text-secondary"
			>
				{entry.frontmatter.publishedAt}
			</time>
			<a
				href={blogUrl(`/entries/${entry.id}/`)}
				style={{
					viewTransitionName: `entry-title-${entry.id}`,
					viewTransitionClass: "entry-meta",
				}}
				className="after:absolute after:inset-0 text-[0.9em] font-bold leading-snug md:text-[1em] md:leading-normal md:hover:text-hover"
			>
				{entry.frontmatter.title}
			</a>
		</section>
	);
}

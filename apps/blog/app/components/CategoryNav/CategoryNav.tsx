import { blogUrl } from "../../lib/url";
import { CATEGORIES, type Category } from "../../type/category";

type Props = {
	current?: Category;
};

export function CategoryNav({ current }: Props) {
	const links = [
		{ label: "all", path: "/", active: !current },
		...CATEGORIES.map((category) => ({
			label: category,
			path: `/categories/${category}/`,
			active: current === category,
		})),
	];
	return (
		<nav
			aria-label="カテゴリー"
			className="col-[content] flex gap-4 md:col-[side] md:row-start-1 md:flex-col md:gap-2 md:self-start md:justify-self-end md:items-end"
		>
			{links.map(({ label, path, active }) => (
				<a
					key={label}
					href={blogUrl(path)}
					aria-current={active ? "page" : undefined}
					style={
						label === "all"
							? undefined
							: {
									viewTransitionName: `category-${label}`,
									viewTransitionClass: "entry-meta",
								}
					}
					className="px-2 py-1 text-secondary hover:text-hover aria-[current=page]:bg-green-4 aria-[current=page]:text-primary"
				>
					{label}
				</a>
			))}
		</nav>
	);
}

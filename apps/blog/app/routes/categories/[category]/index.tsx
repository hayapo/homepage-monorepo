import type { Env } from "hono";
import { ssgParams } from "hono/ssg";
import { createRoute } from "honox/factory";
import { CategoryNav } from "../../../components/CategoryNav/CategoryNav";
import { EntryList } from "../../../components/EntryList/EntryList";
import { Pagination } from "../../../components/Pagination/Pagination";
import { getEntries } from "../../../lib/entries";
import { CATEGORIES, isCategory } from "../../../type/category";

const param = ssgParams<Env>((_c) =>
	CATEGORIES.map((category) => ({ category })),
);

export default createRoute(param, (c) => {
	const category = c.req.param("category");
	if (!isCategory(category)) {
		return c.notFound();
	}

	const { entries, hasPrevious, hasNext } = getEntries(1, category);

	return c.render(
		<div className="page-grid gap-y-4 pt-4 md:gap-y-0">
			<CategoryNav current={category} />
			<div className="col-[content] flex flex-col gap-4 md:row-start-1">
				<EntryList entries={entries} />
				<Pagination
					currentPage={1}
					hasPrevious={hasPrevious}
					hasNext={hasNext}
					basePath={`/categories/${category}/`}
				/>
			</div>
		</div>,
	);
});

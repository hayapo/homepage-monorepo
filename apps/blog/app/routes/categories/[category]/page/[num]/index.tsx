import type { Env } from "hono";
import { ssgParams } from "hono/ssg";
import { createRoute } from "honox/factory";
import { CategoryNav } from "../../../../../components/CategoryNav/CategoryNav";
import { EntryList } from "../../../../../components/EntryList/EntryList";
import { Pagination } from "../../../../../components/Pagination/Pagination";
import {
	getAllEntries,
	getEntries,
	getMaxPageNum,
} from "../../../../../lib/entries";
import { CATEGORIES, isCategory } from "../../../../../type/category";

const param = ssgParams<Env>((_c) =>
	CATEGORIES.flatMap((category) => {
		const maxPageNum = getMaxPageNum(getAllEntries(category));
		const params = [];
		for (let num = 2; num <= maxPageNum; num++) {
			params.push({ category, num: num.toString() });
		}
		return params;
	}),
);

export default createRoute(param, (c) => {
	const category = c.req.param("category");
	const numStr = c.req.param("num");
	if (!isCategory(category) || !numStr) {
		return c.notFound();
	}
	const pageNum = Number(numStr);
	if (
		!/^\d+$/.test(numStr) ||
		!Number.isInteger(pageNum) ||
		pageNum < 2 ||
		pageNum > getMaxPageNum(getAllEntries(category))
	) {
		return c.notFound();
	}

	const { entries, hasPrevious, hasNext } = getEntries(pageNum, category);

	return c.render(
		<div className="page-grid gap-y-4 pt-4 md:gap-y-0">
			<CategoryNav current={category} />
			<div className="col-[content] flex flex-col gap-4 md:row-start-1">
				<EntryList entries={entries} />
				<Pagination
					currentPage={pageNum}
					hasPrevious={hasPrevious}
					hasNext={hasNext}
					basePath={`/categories/${category}/`}
				/>
			</div>
		</div>,
	);
});

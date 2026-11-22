import type { Env } from "hono";
import { ssgParams } from "hono/ssg";
import { createRoute } from "honox/factory";
import { EntryList } from "../../../components/EntryList/EntryList";
import { Pagination } from "../../../components/Pagination/Pagination";
import { getAllEntries, getEntries, getMaxPageNum } from "../../../lib/entries";

const param = ssgParams<Env>((_c) => {
	const entries = getAllEntries();
	const maxPageNum = getMaxPageNum(entries);

	const params = [];
	for (let num = 1; num <= maxPageNum; num++) {
		if (num <= 1) {
			continue;
		}
		params.push({ num: num.toString() });
	}
	return params;
});

export default createRoute(param, (c) => {
	const numStr = c.req.param("num");
	if (!numStr) {
		return c.notFound();
	}
	const pageNum = Number(numStr);
	if (
		!/^\d+$/.test(numStr) ||
		!Number.isInteger(pageNum) ||
		pageNum < 2 ||
		pageNum > getMaxPageNum(getAllEntries())
	) {
		return c.notFound();
	}

	const { entries, hasPrevious, hasNext } = getEntries(pageNum);

	return c.render(
		<div className="grid w-full grid-cols-1 gap-4 md:grid-cols-12 md:gap-0">
			<div className="flex flex-col gap-4 max-w-2xl md:col-start-5 md:col-end-13">
				<EntryList entries={entries} />
				<Pagination
					currentPage={pageNum}
					hasPrevious={hasPrevious}
					hasNext={hasNext}
				/>
			</div>
		</div>,
	);
});

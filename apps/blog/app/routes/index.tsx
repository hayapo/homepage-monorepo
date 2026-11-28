import { createRoute } from "honox/factory";
import { CategoryNav } from "../components/CategoryNav/CategoryNav";
import { EntryList } from "../components/EntryList/EntryList";
import { Pagination } from "../components/Pagination/Pagination";
import { getEntries } from "../lib/entries";

export default createRoute((c) => {
	const { entries, hasPrevious, hasNext } = getEntries(1);
	return c.render(
		<div className="page-grid gap-y-4 pt-4 md:gap-y-0">
			<CategoryNav />
			<div className="col-[content] flex flex-col gap-4 md:row-start-1">
				<EntryList entries={entries} />
				<Pagination
					currentPage={1}
					hasPrevious={hasPrevious}
					hasNext={hasNext}
				/>
			</div>
		</div>,
	);
});

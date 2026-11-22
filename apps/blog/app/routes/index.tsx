import { createRoute } from "honox/factory";
import { EntryList } from "../components/EntryList/EntryList";
import { Pagination } from "../components/Pagination/Pagination";
import { getEntries } from "../lib/entries";

export default createRoute((c) => {
	const { entries, hasPrevious, hasNext } = getEntries(1);
	return c.render(
		<div className="grid w-full grid-cols-1 gap-4 md:grid-cols-12 md:gap-0">
			<div className="flex flex-col gap-4 max-w-2xl md:col-start-5 md:col-end-13">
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

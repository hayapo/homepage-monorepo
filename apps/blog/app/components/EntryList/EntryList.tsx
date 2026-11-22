import type { Entry } from "../../lib/entries";
import { EntryListItem } from "./EntryListItem/EntryListItem";

type Props = {
	entries: Entry[];
};

export function EntryList({ entries }: Props) {
	return (
		<div className="flex flex-col gap-4">
			{entries.map((entry) => {
				return <EntryListItem key={entry.id} entry={entry} />;
			})}
		</div>
	);
}

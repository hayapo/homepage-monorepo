import type { Entry } from "../../lib/entries";
import { EntryListItem } from "./EntryListItem/EntryListItem";

type Props = {
	entries: Entry[];
};

export function EntryList({ entries }: Props) {
	if (entries.length === 0) {
		return <p className="text-secondary">No entries yet.</p>;
	}
	return (
		<div className="group/list -my-1 flex flex-col md:-my-2">
			{entries.map((entry) => {
				return <EntryListItem key={entry.id} entry={entry} />;
			})}
		</div>
	);
}

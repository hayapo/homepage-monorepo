import { useState } from "hono/jsx";
import { request } from "../editor/api";
import { authorizeGitHub } from "../editor/githubAuth";

type Props =
	| { kind: "published"; slug: string; title: string }
	| { kind: "draft"; id: string; title: string };

export default function EntryActions(props: Props) {
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	const unpublish = async () => {
		if (props.kind !== "published") return;
		if (
			!confirm(
				`「${props.title}」を非公開に戻します。GitHub から記事を削除し、下書きに移します。`,
			)
		)
			return;
		setBusy(true);
		setError("");
		try {
			await authorizeGitHub();
			const { draftId } = await request<{ draftId: string }>(
				`/api/gh/entries/${encodeURIComponent(props.slug)}/unpublish`,
				{ method: "POST" },
			);
			location.href = `/?tab=drafts&done=${encodeURIComponent(draftId)}`;
		} catch (e) {
			setError(e instanceof Error ? e.message : String(e));
			setBusy(false);
		}
	};

	const remove = async () => {
		if (props.kind !== "draft") return;
		if (!confirm(`下書き「${props.title}」を削除します。元に戻せません。`))
			return;
		setBusy(true);
		try {
			await request(`/api/drafts/${props.id}`, { method: "DELETE" });
			location.reload();
		} catch (e) {
			setError(e instanceof Error ? e.message : String(e));
			setBusy(false);
		}
	};

	return (
		<span class="flex flex-wrap items-center gap-2">
			{props.kind === "published" ? (
				<>
					<a class="admin-button" href={`/entries/${props.slug}/edit`}>
						編集
					</a>
					<button
						type="button"
						class="admin-button"
						disabled={busy}
						onClick={() => void unpublish()}
					>
						非公開に戻す
					</button>
					<a
						class="admin-button"
						href={`https://hayapo.dev/blog/entries/${props.slug}/`}
						target="_blank"
						rel="noopener noreferrer"
					>
						記事を見る
					</a>
				</>
			) : (
				<>
					<a class="admin-button" href={`/drafts/${props.id}`}>
						編集
					</a>
					<button
						type="button"
						class="admin-button"
						disabled={busy}
						onClick={() => void remove()}
					>
						削除
					</button>
				</>
			)}
			{error && (
				<span role="alert" class="text-red-500 text-sm">
					{error}
				</span>
			)}
		</span>
	);
}

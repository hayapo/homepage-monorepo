import { createRoute } from "honox/factory";
import EntryActions from "../islands/EntryActions";
import { listDraftSummaries, listPublished, readGitHub } from "../lib/entries";

const date = (iso: string) =>
	new Date(iso).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" });

export default createRoute(async (c) => {
	const tab = c.req.query("tab") === "published" ? "published" : "drafts";
	const [published, drafts] = await Promise.all([
		listPublished(readGitHub(c.env)),
		listDraftSummaries(c.env),
	]);
	const done = c.req.query("done");
	const tabLink = (name: typeof tab, label: string, count: number) => (
		<a
			href={`/?tab=${name}`}
			aria-current={tab === name ? "page" : undefined}
			class={`px-3 py-1 ${tab === name ? "bg-green-4 text-green-12" : "text-secondary hover:text-primary"}`}
		>
			{label}（{count}）
		</a>
	);
	return c.render(
		<div class="flex flex-col gap-4">
			{done && (
				<p class="border border-green-7 bg-green-3 px-2 py-1 text-sm">
					{tab === "published"
						? "コミットしました。Workers Builds のデプロイが終わると公開ページに反映されます。"
						: "非公開に戻しました。記事は下書きに移っています。"}
				</p>
			)}
			<nav class="flex gap-2 border-b border-gray-6">
				{tabLink("drafts", "下書き", drafts.length)}
				{tabLink("published", "公開中", published.length)}
			</nav>
			<ul class="flex flex-col divide-y divide-gray-6">
				{tab === "drafts"
					? drafts.map((d) => (
							<li
								class="flex flex-wrap items-center justify-between gap-2 py-2"
								key={d.id}
							>
								<span class="flex flex-col">
									<span>{d.title}</span>
									<span class="text-sm text-secondary">
										{d.category || "未設定"} ・ {d.slug} ・ {date(d.updated_at)}{" "}
										・ {d.published_slug ? "公開中の記事の編集中" : "未公開"}
									</span>
								</span>
								<EntryActions kind="draft" id={d.id} title={d.title} />
							</li>
						))
					: published.map((e) => (
							<li
								class="flex flex-wrap items-center justify-between gap-2 py-2"
								key={e.slug}
							>
								<span class="flex flex-col">
									<span>{e.title}</span>
									<span class="text-sm text-secondary">
										{e.category} ・ {e.slug} ・ {e.publishedAt}
										{e.updatedAt ? `（更新 ${e.updatedAt}）` : ""}
									</span>
								</span>
								<EntryActions kind="published" slug={e.slug} title={e.title} />
							</li>
						))}
			</ul>
			{(tab === "drafts" ? drafts : published).length === 0 && (
				<p class="text-secondary">まだありません。</p>
			)}
		</div>,
		{ title: "記事" },
	);
});

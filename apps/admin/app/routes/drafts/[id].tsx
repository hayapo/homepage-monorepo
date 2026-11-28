import { createRoute } from "honox/factory";
import Editor from "../../islands/Editor";
import { getDraft } from "../../lib/drafts";
import { readGitHub, readPublished } from "../../lib/entries";
import { isDraftId } from "../../lib/validate";

export default createRoute(async (c) => {
	const id = c.req.param("id");
	const draft = isDraftId(id) ? await getDraft(c.env, id) : null;
	if (!draft) return c.notFound();
	const published = draft.published_slug
		? await readPublished(readGitHub(c.env), draft.published_slug)
		: null;
	return c.render(
		<Editor
			draftId={draft.id}
			version={draft.version}
			slug={draft.slug}
			source={draft.source}
			publishedSlug={draft.published_slug}
			baseCommit={draft.base_commit}
			draftSavedAt={draft.updated_at}
			publishedFiles={published?.files ?? []}
		/>,
		{ title: draft.slug || "下書き" },
	);
});

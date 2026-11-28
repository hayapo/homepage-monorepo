import { createRoute } from "honox/factory";
import Editor from "../../../islands/Editor";
import { draftForPublished } from "../../../lib/drafts";
import { readGitHub, readPublished } from "../../../lib/entries";
import { isSlug } from "../../../lib/validate";

export default createRoute(async (c) => {
	const slug = c.req.param("slug");
	if (!isSlug(slug)) return c.notFound();
	const draft = await draftForPublished(c.env, slug);
	if (draft) return c.redirect(`/drafts/${draft.id}`);
	const entry = await readPublished(readGitHub(c.env), slug);
	if (!entry) return c.notFound();
	return c.render(
		<Editor
			draftId={null}
			version={null}
			slug={slug}
			source={entry.source}
			publishedSlug={slug}
			baseCommit={entry.head}
			draftSavedAt={null}
			publishedFiles={entry.files}
		/>,
		{ title: slug },
	);
});

import { createRoute } from "honox/factory";
import Editor from "../../islands/Editor";

const TEMPLATE = `---
title: ""
description: ""
category: "tech"
---

`;

export default createRoute((c) =>
	c.render(
		<Editor
			draftId={null}
			version={null}
			slug=""
			source={TEMPLATE}
			publishedSlug={null}
			baseCommit={null}
			draftSavedAt={null}
			publishedFiles={[]}
		/>,
		{ title: "新規作成" },
	),
);

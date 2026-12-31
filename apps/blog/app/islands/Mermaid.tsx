import { renderMermaid } from "@repo/blog-content/mermaid";
import { useEffect } from "hono/jsx";

export default function Mermaid() {
	useEffect(() => {
		if (!document.querySelector("pre.mermaid")) return;
		void renderMermaid(
			document.documentElement.classList.contains("dark"),
		).then((mermaid) =>
			mermaid.run({ querySelector: "pre.mermaid", suppressErrors: true }),
		);
	}, []);

	return null;
}

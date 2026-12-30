export async function renderMermaid(dark: boolean) {
	const { default: mermaid } = await import("mermaid");
	mermaid.initialize({ startOnLoad: false, theme: dark ? "dark" : "default" });
	return mermaid;
}

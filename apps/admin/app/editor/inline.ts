export function renderInline(text: string): DocumentFragment {
	const fragment = document.createDocumentFragment();
	const pattern =
		/`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
	let last = 0;
	for (const match of text.matchAll(pattern)) {
		fragment.appendChild(
			document.createTextNode(text.slice(last, match.index)),
		);
		const [, code, strong, em, label, href] = match;
		if (code !== undefined) fragment.appendChild(element("code", code));
		else if (strong !== undefined)
			fragment.appendChild(element("strong", strong));
		else if (em !== undefined) fragment.appendChild(element("em", em));
		else {
			const link = element("a", label);
			if (/^https?:\/\//.test(href)) {
				link.setAttribute("href", href);
				link.setAttribute("target", "_blank");
				link.setAttribute("rel", "noopener noreferrer");
			}
			fragment.appendChild(link);
		}
		last = match.index + match[0].length;
	}
	fragment.appendChild(document.createTextNode(text.slice(last)));
	return fragment;
}

function element(tag: string, text: string): HTMLElement {
	const el = document.createElement(tag);
	el.textContent = text;
	return el;
}

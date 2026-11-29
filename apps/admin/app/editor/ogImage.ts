// 記事の OG 画像（1200×630）を Canvas で描く。色は @repo/ui のライトテーマの値
const WIDTH = 1200;
const HEIGHT = 630;
const PADDING = 64;
const FONT = '"M PLUS 1 Code", monospace';
const TITLE_SIZE = 64;
const TITLE_LINE = 92;
const MAX_LINES = 3;

/** 英数字の並びは切らず、和文は 1 文字ずつ折り返せるように分ける */
const tokens = (text: string) =>
	text.match(/[A-Za-z0-9_.,:;!?'"()[\]/-]+|\s+|./gsu) ?? [];

export function wrapTitle(
	title: string,
	maxWidth: number,
	measure: (text: string) => number,
	maxLines = MAX_LINES,
): string[] {
	const lines: string[] = [];
	let line = "";
	for (const token of tokens(title)) {
		if (line && measure(line + token) > maxWidth) {
			lines.push(line.trimEnd());
			line = token.trimStart();
		} else line += token;
	}
	if (line.trim()) lines.push(line.trimEnd());
	if (lines.length <= maxLines) return lines;
	let last = lines[maxLines - 1];
	while (last && measure(`${last}…`) > maxWidth) last = last.slice(0, -1);
	return [...lines.slice(0, maxLines - 1), `${last}…`];
}

const loadImage = (src: string) =>
	new Promise<HTMLImageElement>((resolve, reject) => {
		const image = new Image();
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error(`${src} を読み込めませんでした`));
		image.src = src;
	});

export async function ogImage(title: string): Promise<Blob> {
	// フォントが読み込めなくても monospace で描けるので、失敗は無視する
	await document.fonts
		.load(`700 ${TITLE_SIZE}px "M PLUS 1 Code"`, `${title}hayapo.dev/blog`)
		.catch(() => {});
	const profile = await loadImage("/profile_square.webp");
	const canvas = document.createElement("canvas");
	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("Canvas が使えません");

	ctx.fillStyle = "#fcfcfd";
	ctx.fillRect(0, 0, WIDTH, HEIGHT);
	ctx.strokeStyle = "#d8d9e0";
	ctx.lineWidth = 2;
	ctx.strokeRect(24, 24, WIDTH - 48, HEIGHT - 48);

	const size = 96;
	ctx.save();
	ctx.beginPath();
	ctx.arc(PADDING + size / 2, PADDING + size / 2, size / 2, 0, Math.PI * 2);
	ctx.clip();
	ctx.drawImage(profile, PADDING, PADDING, size, size);
	ctx.restore();

	ctx.textBaseline = "middle";
	ctx.font = `700 36px ${FONT}`;
	ctx.fillStyle = "#62636c";
	ctx.fillText("hayapo.dev/blog", PADDING + size + 28, PADDING + size / 2);

	ctx.font = `700 ${TITLE_SIZE}px ${FONT}`;
	ctx.fillStyle = "#1e1f24";
	const lines = wrapTitle(
		title,
		WIDTH - PADDING * 2,
		(text) => ctx.measureText(text).width,
	);
	// 題名はプロフィール画像の下の残りの高さで、上下の中央にそろえる
	const top = PADDING + size;
	const start =
		top +
		(HEIGHT - PADDING - top - TITLE_LINE * lines.length) / 2 +
		TITLE_LINE / 2;
	lines.forEach((line, i) => {
		ctx.fillText(line, PADDING, start + TITLE_LINE * i);
	});

	return new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) =>
				blob ? resolve(blob) : reject(new Error("OG 画像を作れませんでした")),
			"image/png",
		),
	);
}

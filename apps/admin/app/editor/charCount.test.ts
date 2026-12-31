import { describe, expect, test } from "vitest";
import { countChars } from "./charCount";

describe("countChars", () => {
	test("frontmatter は数えない", () => {
		expect(countChars('---\ntitle: "長いタイトル"\n---\n\n本文')).toBe(2);
	});

	test("見出しの記号は数えない", () => {
		expect(countChars("## 見出し")).toBe(3);
	});

	test("強調の記号は数えない", () => {
		expect(countChars("**太字**")).toBe(2);
		expect(countChars("*斜体*")).toBe(2);
		expect(countChars("~~取消~~")).toBe(2);
	});

	test("リンクはリンクテキストだけ数える", () => {
		expect(countChars('[リンク](https://example.com "t")')).toBe(3);
		expect(countChars("[参照][a]\n\n[a]: https://example.com")).toBe(2);
	});

	test("画像は数えない", () => {
		expect(countChars("![説明](./a.webp)")).toBe(0);
	});

	test("コードブロックは中身だけ数える", () => {
		expect(countChars("```ts\nconst a = 1;\n```")).toBe(9);
	});

	test("インラインコードは中身だけ数える", () => {
		expect(countChars("`x`")).toBe(1);
	});

	test("空白と改行は数えない", () => {
		expect(countChars("あ い　う\tえ\n\nお")).toBe(5);
	});

	test("JSX のタグと属性、式、import/export は数えない", () => {
		expect(countChars('<Note title="属性">中身</Note>')).toBe(2);
		expect(countChars("あ{式}い")).toBe(2);
		expect(
			countChars("import A from './a'\n\nexport const b = 1\n\n本文"),
		).toBe(2);
	});

	test("脚注は定義の文だけ数える", () => {
		expect(countChars("本文[^1]\n\n[^1]: 脚注文")).toBe(5);
	});

	test("表はセルの文字だけ数える", () => {
		expect(countChars("| a | b |\n| --- | --- |\n| cd | e |")).toBe(5);
	});

	test("閉じていない { は MDX として読めないので、文字として数える", () => {
		expect(countChars("あい{う")).toBe(4);
	});

	test("MDX として読めない本文は HTML タグを除いた文字を数える", () => {
		expect(countChars("a < b あ")).toBe(4);
		expect(countChars("<Note>あ")).toBe(1);
	});

	test("import の直後の行は同じブロックなので、読めなければ文字として数える", () => {
		expect(countChars("import A from './a'\nあい")).toBe(18);
	});

	test("HTML コメントと、その行に続く文字は数えない", () => {
		expect(countChars("<!-- c -->あ")).toBe(0);
		expect(countChars("<!-- c -->\n\nあ")).toBe(1);
	});

	test("HTML タグは数えず、中の文字を数える", () => {
		expect(countChars("<div>あ</div>")).toBe(1);
	});

	test("区切り線と改行は数えない", () => {
		expect(countChars("あ\n\n---\n\nい")).toBe(2);
		expect(countChars("あ  \nい")).toBe(2);
	});

	test("参照形式の画像と定義は数えない", () => {
		expect(countChars("![a][r]\n\n[r]: ./x.webp")).toBe(0);
		expect(countChars("![a][r]あ\n\n[r]: ./x.webp")).toBe(1);
	});

	test("脚注の参照は数えない", () => {
		expect(countChars("あ[^1]\n\n[^1]: い")).toBe(2);
	});

	test("絵文字の結合文字列は1文字として数える", () => {
		expect(countChars("👨‍👩‍👧")).toBe(1);
	});
});

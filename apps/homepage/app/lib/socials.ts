import {
	type SimpleIcon,
	siBluesky,
	siGithub,
	siMastodon,
	siX,
	siZenn,
} from "simple-icons";

export const TWITTER_ID = "_hayapo";
export const GITHUB_ID = "hayapo";
export const MASTODON_ID = "hayapo";
export const BLUESKY_ID = "hayapo.dev";
export const ZENN_ID = "hayapo_2501";

// 開発中は homepage の開発サーバーが /blog を中継するので、相対パスにする（Tunnel 越しでも開ける）
export const blogURL = import.meta.env.DEV
	? "/blog/"
	: "https://hayapo.dev/blog";

type Social = {
	name: string;
	id: string;
	url: string;
	icon: SimpleIcon;
	/** ブランドカラーが黒のものは、ダークモードで見えるよう文字色を使う */
	monochrome?: boolean;
};

export const socials: Social[] = [
	{
		name: "github",
		id: GITHUB_ID,
		url: `https://github.com/${GITHUB_ID}`,
		icon: siGithub,
		monochrome: true,
	},
	{
		name: "twitter",
		id: TWITTER_ID,
		url: `https://x.com/${TWITTER_ID}`,
		icon: siX,
		monochrome: true,
	},
	{
		name: "bluesky",
		id: BLUESKY_ID,
		url: `https://bsky.app/profile/${BLUESKY_ID}`,
		icon: siBluesky,
	},
	{
		name: "mastodon",
		id: MASTODON_ID,
		url: `https://mstdn.jp/@${MASTODON_ID}`,
		icon: siMastodon,
	},
	{
		name: "zenn",
		id: ZENN_ID,
		url: `https://zenn.dev/${ZENN_ID}`,
		icon: siZenn,
	},
];

/** hayapo.dev 配下のページ。ヘッダーの補完ウィンドウに候補として出す */
export const pages = [{ name: "blog", description: "blog", url: blogURL }];

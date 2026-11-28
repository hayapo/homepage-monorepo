export function authorizeGitHub(): Promise<void> {
	return new Promise((resolve, reject) => {
		const popup = window.open(
			"/auth/github/start",
			"github-auth",
			"popup,width=600,height=760",
		);
		if (!popup)
			return reject(
				new Error(
					"ポップアップがブロックされました。許可してからもう一度押してください",
				),
			);
		const channel = new BroadcastChannel("github-auth");
		let timedOut = false;
		const timeout = setTimeout(() => {
			timedOut = true;
			reject(new Error("GitHub の認証が時間内に終わりませんでした"));
		}, 5 * 60_000);
		channel.onmessage = (event: MessageEvent) => {
			const data = event.data as {
				type?: string;
				ok?: boolean;
				error?: string;
			};
			if (data?.type !== "github-auth") return;
			clearTimeout(timeout);
			channel.close();
			if (timedOut) {
				if (data.ok) void fetch("/api/gh/revoke", { method: "POST" });
				return;
			}
			if (data.ok) resolve();
			else reject(new Error(data.error || "GitHub の認証に失敗しました"));
		};
	});
}

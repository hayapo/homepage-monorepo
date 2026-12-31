import { useEffect, useRef, useState } from "hono/jsx";
import { request } from "../editor/api";
import { authorizeGitHub } from "../editor/githubAuth";
import { toUploadImage, uniqueName } from "../editor/images";
import type { EditorHandle } from "../editor/mount";
import {
	type Autosave,
	autosaveDoc,
	clearAutosave,
	clearTempImages,
	deleteTempImage,
	putTempImage,
	readAutosave,
	tempImages,
	writeAutosave,
} from "../editor/storage";
import { getField, todayInJapan } from "../lib/frontmatter";

export type EditorProps = {
	draftId: string | null;
	version: number | null;
	slug: string;
	source: string;
	publishedSlug: string | null;
	baseCommit: string | null;
	draftSavedAt: string | null;
	publishedFiles: string[];
};

const time = (iso: string | null) =>
	iso
		? new Date(iso).toLocaleTimeString("ja-JP", {
				hour: "2-digit",
				minute: "2-digit",
			})
		: "—";

const autosaveKey = (draftId: string | null, publishedSlug: string | null) =>
	draftId
		? `autosave:${draftId}`
		: publishedSlug
			? `autosave:entry:${publishedSlug}`
			: "autosave:new";

const FORMATS: {
	text: string;
	label: string;
	run: (editor: EditorHandle) => void;
}[] = [
	{
		text: "#",
		label: "見出し",
		run: (e) =>
			e.prefix((_, text) =>
				/^#{6} /.test(text) ? "" : /^#{1,5} /.test(text) ? "#" : "# ",
			),
	},
	{ text: "B", label: "太字", run: (e) => e.wrap("**", "**") },
	{ text: "I", label: "斜体", run: (e) => e.wrap("*", "*") },
	{ text: "[]()", label: "リンク", run: (e) => e.wrap("[", "](url)") },
	{ text: "-", label: "リスト", run: (e) => e.prefix("- ") },
	{
		text: "1.",
		label: "番号付きリスト",
		run: (e) => e.prefix((i) => `${i + 1}. `),
	},
	{ text: "⇥", label: "インデントを上げる", run: (e) => e.indent(true) },
	{ text: "⇤", label: "インデントを下げる", run: (e) => e.indent(false) },
	{ text: ">", label: "引用", run: (e) => e.prefix("> ") },
	{ text: "`", label: "コード", run: (e) => e.wrap("`", "`") },
	{
		text: "```",
		label: "コードブロック",
		run: (e) => e.wrap("```\n", "\n```"),
	},
	{ text: "[^]", label: "脚注", run: (e) => e.footnote() },
];

const SERVER = import.meta.env.SSR || import.meta.env.MODE === "production";
const serverOnlyError = () => Promise.reject(new Error("browser only"));

const pageCss = () =>
	[...document.styleSheets]
		.flatMap((sheet) => {
			try {
				return [...sheet.cssRules].map((rule) => rule.cssText);
			} catch {
				return [];
			}
		})
		.join("\n");

export default function Editor(props: EditorProps) {
	const host = useRef<HTMLDivElement>(null);
	const bar = useRef<HTMLDivElement>(null);
	const view = useRef<EditorHandle | null>(null);
	const session = useRef({
		draftId: props.draftId,
		version: props.version,
		key: autosaveKey(props.draftId, props.publishedSlug),
		dirty: false,
		tempUrls: new Map<string, string>(),
		serverImages: new Set<string>(),
		preview: false,
	});
	const [slug, setSlug] = useState(props.slug);
	const [draftSavedAt, setDraftSavedAt] = useState(props.draftSavedAt);
	const [autosavedAt, setAutosavedAt] = useState<string | null>(null);
	const [restore, setRestore] = useState<Autosave | null>(null);
	const [busy, setBusy] = useState("");
	const [message, setMessage] = useState("");
	const [preview, setPreview] = useState(false);
	const [previewHtml, setPreviewHtml] = useState("");
	const [charCount, setCharCount] = useState<number | null>(null);
	const [countFailed, setCountFailed] = useState(false);
	const recount = useRef<() => void>(() => {});

	const resolveImage = (name: string): string | null => {
		const s = session.current;
		const temp = s.tempUrls.get(name);
		if (temp) return temp;
		if (s.draftId && s.serverImages.has(name))
			return `/api/drafts/${s.draftId}/files/${name}`;
		if (props.publishedSlug && props.publishedFiles.includes(name))
			return `/api/entries/${props.publishedSlug}/files/${name}`;
		return null;
	};

	const addImage = async (file: File) => {
		const editor = view.current;
		if (!editor || !file.type.startsWith("image/")) return;
		try {
			const s = session.current;
			const converted = await toUploadImage(file);
			const taken = new Set([
				"og.png",
				...s.tempUrls.keys(),
				...s.serverImages,
				...props.publishedFiles,
			]);
			const name = uniqueName(converted.name, taken);
			await putTempImage(s.key, name, converted.blob);
			s.tempUrls.set(name, URL.createObjectURL(converted.blob));
			editor.insert(`![](./${name})`, 2);
			editor.focus();
		} catch (error) {
			setMessage(error instanceof Error ? error.message : String(error));
		}
	};

	useEffect(() => {
		const parent = host.current;
		const stickyBar = bar.current;
		if (!parent || !stickyBar) return;
		const s = session.current;
		let timer: ReturnType<typeof setTimeout> | undefined;
		let countTimer: ReturnType<typeof setTimeout> | undefined;
		let destroyed = false;
		const beforeUnload = (event: BeforeUnloadEvent) => {
			if (s.dirty) event.preventDefault();
		};
		window.addEventListener("beforeunload", beforeUnload);
		const worker = SERVER
			? undefined
			: new Worker(new URL("../editor/charCount.worker.ts", import.meta.url), {
					type: "module",
				});
		let requested = 0;
		let shown = 0;
		if (worker)
			worker.onmessage = ({
				data,
			}: MessageEvent<{ id: number; count: number }>) => {
				if (data.id < shown) return;
				shown = data.id;
				setCharCount(data.count);
			};
		if (worker) worker.onerror = () => setCountFailed(true);
		recount.current = () => {
			const editor = view.current;
			if (editor) worker?.postMessage({ id: ++requested, text: editor.doc() });
		};
		void (SERVER ? serverOnlyError() : import("../editor/mount")).then(
			({ mountEditor }) => {
				if (destroyed) return;
				const editor = mountEditor({
					parent,
					stickyBar,
					source: props.source,
					resolveImage,
					onSave: () => void saveDraft().catch(() => {}),
					onTogglePreview: () => void togglePreview(),
					onImages: (files) => {
						for (const file of files) void addImage(file);
					},
					onChange: (handle) => {
						s.dirty = true;
						clearTimeout(countTimer);
						countTimer = setTimeout(recount.current, 300);
						clearTimeout(timer);
						timer = setTimeout(() => {
							const saved = writeAutosave(s.key, handle.toJSON());
							if (saved) setAutosavedAt(saved);
						}, 500);
					},
				});
				view.current = editor;
				recount.current();
				const saved = readAutosave(s.key);
				if (saved && autosaveDoc(saved) !== props.source) setRestore(saved);
				void tempImages(s.key).then((images) => {
					for (const [name, blob] of images)
						s.tempUrls.set(name, URL.createObjectURL(blob));
					if (images.size) editor.refreshImages();
				});
				if (s.draftId)
					void request<string[]>(`/api/drafts/${s.draftId}/files`).then(
						(names) => {
							s.serverImages = new Set(names);
							editor.refreshImages();
						},
					);
			},
		);
		return () => {
			destroyed = true;
			window.removeEventListener("beforeunload", beforeUnload);
			clearTimeout(timer);
			clearTimeout(countTimer);
			worker?.terminate();
			view.current?.destroy();
		};
	}, []);

	const doRestore = () => {
		const editor = view.current;
		if (!editor || !restore) return;
		editor.restore(restore.state);
		recount.current();
		session.current.dirty = true;
		setRestore(null);
	};

	const discardRestore = () => {
		clearAutosave(session.current.key);
		void clearTempImages(session.current.key);
		setRestore(null);
	};

	async function saveDraft(): Promise<string> {
		const editor = view.current;
		const s = session.current;
		if (!editor) throw new Error("editor not ready");
		setBusy("下書きを保存中…");
		setMessage("");
		try {
			const source = editor.doc();
			const currentSlug =
				(document.getElementById("slug") as HTMLInputElement | null)?.value ??
				slug;
			const oldKey = s.key;
			if (!s.draftId) {
				const created = await request<{
					id: string;
					version: number;
					updated_at: string;
				}>("/api/drafts", {
					method: "POST",
					json: {
						slug: currentSlug,
						source,
						published_slug: props.publishedSlug,
						base_commit: props.baseCommit,
					},
				});
				s.draftId = created.id;
				s.version = created.version;
				setDraftSavedAt(created.updated_at);
				history.replaceState(null, "", `/drafts/${created.id}`);
			} else {
				const saved = await request<{ version: number; updated_at: string }>(
					`/api/drafts/${s.draftId}`,
					{
						method: "PUT",
						json: { slug: currentSlug, source, version: s.version },
					},
				);
				s.version = saved.version;
				setDraftSavedAt(saved.updated_at);
			}
			const { referencedImages } = await (SERVER
				? serverOnlyError()
				: import("../lib/validate"));
			const used = new Set(referencedImages(source));
			const images = [...(await tempImages(oldKey))].filter(([name]) =>
				used.has(name),
			);
			for (const [name, blob] of images) {
				await request(`/api/drafts/${s.draftId}/files/${name}`, {
					method: "PUT",
					body: blob,
					headers: { "content-type": blob.type || "image/webp" },
				});
				s.serverImages.add(name);
			}
			await Promise.all(images.map(([name]) => deleteTempImage(oldKey, name)));
			clearAutosave(oldKey);
			s.key = autosaveKey(s.draftId, props.publishedSlug);
			s.dirty = editor.doc() !== source;
			return s.draftId;
		} catch (error) {
			setMessage(error instanceof Error ? error.message : String(error));
			throw error;
		} finally {
			setBusy("");
		}
	}

	const publishDates = () => {
		const today = todayInJapan();
		const source = view.current?.doc() ?? props.source;
		if (props.publishedSlug)
			return {
				label: `updatedAt: ${today} で更新します`,
				publishedAt: getField(props.source, "publishedAt") ?? today,
				updatedAt: today,
			};
		const existing = getField(source, "publishedAt");
		return existing
			? {
					label: `publishedAt: ${existing} のまま、updatedAt: ${today} で公開します`,
					publishedAt: existing,
					updatedAt: today,
				}
			: {
					label: `publishedAt: ${today} で公開します`,
					publishedAt: today,
					updatedAt: undefined,
				};
	};

	async function publish() {
		const dates = publishDates();
		if (!confirm(`${dates.label}\nGitHub の認証画面が開きます。`)) return;
		const auth = authorizeGitHub();
		let authorized = false;
		try {
			const id =
				session.current.dirty || !session.current.draftId
					? await saveDraft()
					: session.current.draftId;
			setBusy("OG 画像を作成中…");
			const source = view.current?.doc() ?? props.source;
			const { ogImage } = await (SERVER
				? serverOnlyError()
				: import("../editor/ogImage"));
			await request(`/api/drafts/${id}/files/og.png`, {
				method: "PUT",
				body: await ogImage(getField(source, "title") ?? slug),
				headers: { "content-type": "image/png" },
			});
			setBusy("GitHub の認証を待っています…");
			await auth;
			authorized = true;
			setBusy("GitHub にコミット中…");
			const result = await request<{ slug: string }>(
				`/api/gh/drafts/${id}/publish`,
				{ method: "POST" },
			);
			session.current.dirty = false;
			clearAutosave(session.current.key);
			location.href = `/?tab=published&done=${encodeURIComponent(result.slug)}`;
		} catch (error) {
			if (!authorized)
				void auth
					.then(() => request("/api/gh/revoke", { method: "POST" }))
					.catch(() => {});
			setMessage(error instanceof Error ? error.message : String(error));
			setBusy("");
		}
	}

	async function togglePreview() {
		if (session.current.preview) {
			session.current.preview = false;
			setPreview(false);
			view.current?.focus();
			return;
		}
		const editor = view.current;
		if (!editor) return;
		setBusy("本番プレビューを作成中…");
		setMessage("");
		try {
			const source = editor.doc();
			const { referencedImages } = await (SERVER
				? serverOnlyError()
				: import("../lib/validate"));
			const images = new Map<string, Blob>();
			for (const name of referencedImages(source)) {
				const url = resolveImage(name);
				if (url) images.set(name, await (await fetch(url)).blob());
			}
			const { previewDocument } = await (SERVER
				? serverOnlyError()
				: import("../editor/previewDocument"));
			const html = await previewDocument({
				source,
				images,
				css: pageCss(),
				dates: publishDates(),
				dark: document.documentElement.classList.contains("dark"),
			});
			setPreviewHtml(html);
			session.current.preview = true;
			setPreview(true);
		} catch (error) {
			setMessage(
				`本番プレビューを作れませんでした: ${error instanceof Error ? error.message : String(error)}`,
			);
		} finally {
			setBusy("");
		}
	}

	const pickImage = (event: Event) => {
		const input = event.currentTarget as HTMLInputElement;
		for (const file of input.files ?? []) void addImage(file);
		input.value = "";
	};

	return (
		<div class="flex flex-col gap-3">
			<div
				ref={bar}
				class="sticky top-0 z-10 flex flex-col gap-2 border-b border-gray-6 bg-background py-2"
			>
				<div class="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
					<label class="flex items-center gap-1">
						slug
						<input
							id="slug"
							class="w-48 border border-gray-7 bg-gray-2 px-1"
							value={slug}
							readOnly={Boolean(props.publishedSlug)}
							onInput={(e: Event) => {
								session.current.dirty = true;
								setSlug((e.currentTarget as HTMLInputElement).value);
							}}
							pattern="[a-z0-9]+(-[a-z0-9]+)*"
						/>
					</label>
					<span class="text-secondary">
						一時保存 {time(autosavedAt)} ／ 下書き保存 {time(draftSavedAt)}
					</span>
					<span class="text-secondary tabular-nums">
						本文 {charCount === null ? "—" : charCount.toLocaleString("ja-JP")}{" "}
						文字{countFailed && "（数えられません）"}
					</span>
					<span class="flex flex-wrap gap-2 md:ml-auto">
						<label class="admin-button cursor-pointer">
							画像を追加
							<input
								type="file"
								accept="image/*"
								multiple
								class="hidden"
								onChange={pickImage}
							/>
						</label>
						<button
							type="button"
							class="admin-button"
							onClick={() => void togglePreview()}
							disabled={Boolean(busy)}
						>
							{preview ? "エディタに戻る" : "本番プレビュー"}
						</button>
						<button
							type="button"
							class="admin-button"
							onClick={() => void saveDraft().catch(() => {})}
							disabled={Boolean(busy)}
						>
							下書き保存
						</button>
						<button
							type="button"
							class="admin-button admin-primary"
							onClick={() => void publish()}
							disabled={Boolean(busy)}
						>
							{props.publishedSlug ? "更新" : "公開"}
						</button>
					</span>
				</div>
				<div
					hidden={preview}
					class="flex gap-2 overflow-x-auto"
					role="toolbar"
					aria-label="書式"
				>
					{FORMATS.map((f) => (
						<button
							type="button"
							class="admin-button shrink-0"
							aria-label={f.label}
							title={f.label}
							onPointerDown={(e: Event) => e.preventDefault()}
							onClick={() => {
								const editor = view.current;
								if (!editor) return;
								f.run(editor);
								editor.focus();
							}}
						>
							{f.text}
						</button>
					))}
				</div>
			</div>
			<div class="flex flex-col gap-3 empty:hidden">
				{busy && <p class="text-secondary text-sm">{busy}</p>}
				{message && (
					<p
						role="alert"
						class="border border-red-500 bg-red-500/10 px-2 py-1 text-sm"
					>
						{message}
					</p>
				)}
				{restore && (
					<div class="flex flex-wrap items-center gap-2 border border-amber-500 bg-amber-500/10 px-2 py-1 text-sm">
						前回の編集の続きがあります（
						{new Date(restore.savedAt).toLocaleString("ja-JP")}）
						<button type="button" class="admin-button" onClick={doRestore}>
							復元
						</button>
						<button type="button" class="admin-button" onClick={discardRestore}>
							破棄
						</button>
					</div>
				)}
			</div>
			<div
				ref={host}
				class="admin-editor"
				style={{ display: preview ? "none" : "block" }}
			/>
			{preview && (
				<iframe
					title="本番プレビュー"
					sandbox=""
					srcdoc={previewHtml}
					class="admin-preview"
				/>
			)}
		</div>
	);
}

export type Autosave = { state: unknown; savedAt: string };

export function readAutosave(key: string): Autosave | null {
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as Autosave) : null;
	} catch {
		return null;
	}
}

export function writeAutosave(key: string, json: unknown): string | null {
	const savedAt = new Date().toISOString();
	try {
		localStorage.setItem(key, JSON.stringify({ state: json, savedAt }));
		return savedAt;
	} catch {
		return null;
	}
}

export function clearAutosave(key: string): void {
	try {
		localStorage.removeItem(key);
	} catch {}
}

export const autosaveDoc = (saved: Autosave): string =>
	(saved.state as { doc?: string })?.doc ?? "";

const DB = "admin-editor";
const STORE = "images";

function open(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const request = indexedDB.open(DB, 1);
		request.onupgradeneeded = () => request.result.createObjectStore(STORE);
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}

async function run<T>(
	mode: IDBTransactionMode,
	fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
	const db = await open();
	return new Promise((resolve, reject) => {
		const request = fn(db.transaction(STORE, mode).objectStore(STORE));
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}

export const putTempImage = (key: string, name: string, blob: Blob) =>
	run("readwrite", (s) => s.put(blob, `${key}|${name}`));

export async function tempImages(key: string): Promise<Map<string, Blob>> {
	const range = IDBKeyRange.bound(`${key}|`, `${key}|￿`);
	const [keys, blobs] = await Promise.all([
		run("readonly", (s) => s.getAllKeys(range)),
		run("readonly", (s) => s.getAll(range)),
	]);
	return new Map(
		keys.map((k, i) => [String(k).slice(key.length + 1), blobs[i] as Blob]),
	);
}

export const deleteTempImage = (key: string, name: string) =>
	run("readwrite", (s) => s.delete(`${key}|${name}`));

export const clearTempImages = (key: string) =>
	run("readwrite", (s) => s.delete(IDBKeyRange.bound(`${key}|`, `${key}|￿`)));

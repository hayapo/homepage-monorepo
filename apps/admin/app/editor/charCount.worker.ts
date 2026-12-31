import { countChars } from "./charCount";

self.onmessage = ({ data }: MessageEvent<{ id: number; text: string }>) => {
	self.postMessage({ id: data.id, count: countChars(data.text) });
};

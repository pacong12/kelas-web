import { api } from '$lib/api.js';
import type { AdminMedia } from './types.js';

/** Media helpers shared by the media picker and the Media page. */

export const kindOf = (file: File): AdminMedia['kind'] =>
	file.type.startsWith('video/') ? 'VIDEO' : file.type.startsWith('image/') ? 'IMAGE' : 'FILE';

/** Video length from the file itself (the API stores it; members see it on the curriculum). */
export function videoDuration(file: File): Promise<number | undefined> {
	return new Promise((resolve) => {
		const v = document.createElement('video');
		v.preload = 'metadata';
		v.onloadedmetadata = () => {
			URL.revokeObjectURL(v.src);
			resolve(Number.isFinite(v.duration) ? Math.round(v.duration) : undefined);
		};
		v.onerror = () => resolve(undefined);
		v.src = URL.createObjectURL(file);
	});
}

function put(url: string, headers: Record<string, string>, file: File, onprogress?: (p: number) => void) {
	return new Promise<void>((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open('PUT', url);
		for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
		xhr.upload.onprogress = (e) => e.lengthComputable && onprogress?.(e.loaded / e.total);
		xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`Upload gagal (${xhr.status}).`)));
		xhr.onerror = () => reject(new Error('Upload gagal: tidak bisa menghubungi penyimpanan file (cek CORS bucket).'));
		xhr.send(file);
	});
}

/** Uploads to R2: the API hands out a signed PUT URL, then the file goes straight to storage. */
export async function uploadMedia(file: File, onprogress?: (p: number) => void): Promise<AdminMedia> {
	const kind = kindOf(file);
	const durationSec = kind === 'VIDEO' ? await videoDuration(file) : undefined;
	const res = await api<{ asset: AdminMedia; upload: { url: string; headers: Record<string, string> } }>('/admin/media/upload-url', {
		body: { kind, filename: file.name, mimeType: file.type || 'application/octet-stream', sizeBytes: file.size, durationSec }
	});
	await put(res.upload.url, res.upload.headers, file, onprogress);
	return res.asset;
}

/** Registers a YouTube video (any link or the 11-character id). */
export const addYouTube = (link: string, durationSec?: number) =>
	api<AdminMedia>('/admin/media', { body: { kind: 'VIDEO', provider: 'YOUTUBE', ref: link.trim(), ...(durationSec ? { durationSec } : {}) } });

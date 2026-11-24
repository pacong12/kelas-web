#!/usr/bin/env node
/**
 * Dev seeder: point the demo class's lesson videos at a YouTube video, so playback, resume and
 * auto-complete can be tested (the demo seed's Bunny refs are placeholders that don't play).
 * Goes through the kelas-api admin API, so validation and the audit log apply.
 *
 * Usage:
 *   ADMIN_EMAIL=… ADMIN_PASSWORD=… node scripts/seed-demo-youtube.mjs
 * Optional: API_URL (default http://localhost:3000), PRODUCT_SLUG (default kelas-demo),
 * YOUTUBE_URL (default below), DURATION_SEC (default 390, the default video's length).
 *
 * Needs a kelas-api with the YOUTUBE media provider (PR #16). Each run registers a new asset; the API
 * normalises the link and stores only the 11-character video ID.
 */

const env = (name, fallback) => {
	const v = process.env[name] ?? fallback;
	if (v === undefined || v === '') {
		console.error(`Missing ${name}. See the usage at the top of this file.`);
		process.exit(1);
	}
	return v;
};

const API = env('API_URL', 'http://localhost:3000').replace(/\/$/, '');
const ADMIN_EMAIL = env('ADMIN_EMAIL');
const ADMIN_PASSWORD = env('ADMIN_PASSWORD');
const PRODUCT_SLUG = env('PRODUCT_SLUG', 'kelas-demo');
const YOUTUBE_URL = env('YOUTUBE_URL', 'https://www.youtube.com/watch?v=-xP4O_edpDA');
const DURATION_SEC = Number(env('DURATION_SEC', '390'));

class HttpError extends Error {
	constructor(status, message) {
		super(message);
		this.status = status;
	}
}

async function call(path, { token, method, body } = {}) {
	const m = method ?? (body !== undefined ? 'POST' : 'GET');
	const res = await fetch(`${API}/api${path}`, {
		method: m,
		headers: {
			...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
			...(token ? { Authorization: `Bearer ${token}` } : {})
		},
		body: body !== undefined ? JSON.stringify(body) : undefined
	});
	const text = await res.text();
	const data = text ? JSON.parse(text) : undefined;
	if (!res.ok) {
		const detail = data?.errors?.length ? `${data.detail} ${data.errors.join('; ')}` : (data?.detail ?? data?.title);
		throw new HttpError(res.status, `${m} ${path} → ${res.status}: ${detail}`);
	}
	return data;
}

const token = (await call('/auth/login', { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } })).accessToken;

const product = (await call('/admin/products', { token })).find((p) => p.slug === PRODUCT_SLUG);
if (!product) throw new Error(`Class "${PRODUCT_SLUG}" not found. Run \`npm run seed:demo\` in kelas-api first.`);

let asset;
try {
	asset = await call('/admin/media', {
		token,
		body: { kind: 'VIDEO', provider: 'YOUTUBE', ref: YOUTUBE_URL, durationSec: DURATION_SEC }
	});
} catch (err) {
	if (err instanceof HttpError && err.status === 400) {
		throw new Error(`${err.message}\nDoes this kelas-api have the YOUTUBE provider (PR #16)? Is YOUTUBE_URL a valid YouTube link?`);
	}
	throw err;
}
console.log(`✓ media YOUTUBE ${asset.ref}`);

const modules = await call(`/admin/products/${product.id}/modules`, { token });
for (const lesson of modules.flatMap((m) => m.lessons)) {
	await call(`/admin/lessons/${lesson.id}`, { token, method: 'PATCH', body: { videoAssetId: asset.id } });
	console.log(`✓ ${lesson.title}`);
}
console.log(`Done: ${PRODUCT_SLUG} lessons now play ${YOUTUBE_URL}`);

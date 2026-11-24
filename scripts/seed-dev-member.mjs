#!/usr/bin/env node
/**
 * Dev seeder: give a member account access to a class and some learning progress, through the
 * kelas-api HTTP API (so every backend rule — validation, encryption, audit log — still applies).
 *
 * Usage (kelas-api must be running and `npm run seed:demo` must have created the demo class):
 *   ADMIN_EMAIL=… ADMIN_PASSWORD=… \
 *   MEMBER_EMAIL=… MEMBER_PASSWORD=… \
 *   node scripts/seed-dev-member.mjs
 *
 * Optional: API_URL (default http://localhost:3000), PRODUCT_SLUG (default kelas-demo), PLAN (default pro),
 * COMPLETE (lessons to mark completed, default 2).
 * Safe to re-run: the enrollment is an upsert and progress writes are idempotent.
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
const MEMBER_EMAIL = env('MEMBER_EMAIL');
const MEMBER_PASSWORD = env('MEMBER_PASSWORD');
const PRODUCT_SLUG = env('PRODUCT_SLUG', 'kelas-demo');
const PLAN = env('PLAN', 'pro');
const COMPLETE = Number(env('COMPLETE', '2'));

async function call(path, { token, method, body } = {}) {
	const res = await fetch(`${API}/api${path}`, {
		method: method ?? (body !== undefined ? 'POST' : 'GET'),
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
		throw new Error(`${method ?? (body !== undefined ? 'POST' : 'GET')} ${path} → ${res.status}: ${detail}`);
	}
	return data;
}

const login = async (email, password) => (await call('/auth/login', { body: { email, password } })).accessToken;

// ── Admin: grant access ──
const admin = await login(ADMIN_EMAIL, ADMIN_PASSWORD);

const users = await call(`/admin/users?search=${encodeURIComponent(MEMBER_EMAIL)}&pageSize=10`, { token: admin });
const user = users.items.find((u) => u.email.toLowerCase() === MEMBER_EMAIL.toLowerCase());
if (!user) throw new Error(`User ${MEMBER_EMAIL} not found. Register it first (/register).`);

const products = await call('/admin/products', { token: admin });
const product = products.find((p) => p.slug === PRODUCT_SLUG);
if (!product) throw new Error(`Class "${PRODUCT_SLUG}" not found. Run \`npm run seed:demo\` in kelas-api first.`);
if (!product.plans.some((p) => p.code === PLAN)) {
	throw new Error(`Plan "${PLAN}" not found in ${PRODUCT_SLUG} (have: ${product.plans.map((p) => p.code).join(', ')}).`);
}

await call('/admin/enrollments', { token: admin, body: { userId: user.id, productId: product.id, planCode: PLAN } });
console.log(`✓ ${MEMBER_EMAIL} → ${PRODUCT_SLUG} (${PLAN})`);

// ── Member: some progress ──
const member = await login(MEMBER_EMAIL, MEMBER_PASSWORD);
const course = await call(`/courses/${PRODUCT_SLUG}`, { token: member });
const lessons = course.modules.flatMap((m) => m.lessons);

// Lessons unlock in order, so walk them sequentially: complete the first COMPLETE, then leave the
// next one half-watched so "continue where you left off" has something to show.
let done = 0;
for (const lesson of lessons) {
	if (done < COMPLETE) {
		await call(`/lessons/${lesson.id}/progress`, { token: member, method: 'PUT', body: { completed: true } });
		console.log(`✓ completed: ${lesson.title}`);
		done++;
	} else {
		const pos = Math.floor((lesson.durationSec ?? 240) / 2);
		await call(`/lessons/${lesson.id}/progress`, { token: member, method: 'PUT', body: { lastPositionSec: pos } });
		console.log(`✓ in progress (${pos}s): ${lesson.title}`);
		break;
	}
}

const checklist = await call(`/courses/${PRODUCT_SLUG}/checklist`, { token: member });
const first = checklist[0];
if (first && !first.done) {
	await call(`/checklist/${first.id}/toggle`, { token: member, body: {} });
	console.log(`✓ checklist: ${first.label}`);
}

const [summary] = (await call('/courses', { token: member })).filter((c) => c.slug === PRODUCT_SLUG);
console.log(`Done: ${summary.completedCount}/${summary.lessonCount} lessons (${summary.progressPercent}%).`);

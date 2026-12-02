import type { Course, CourseLesson } from './types.js';

export const lessonHref = (slug: string, lessonId: string) => `/learn/${slug}/${lessonId}`;

export const flatLessons = (course: Course) => course.modules.flatMap((m) => m.lessons);

/**
 * Where "continue learning" goes: the first open lesson that isn't completed (preferring one already
 * started), else the first lesson. null when nothing is open.
 */
export function nextLesson(course: Course): CourseLesson | null {
	const open = flatLessons(course).filter((l) => !l.locked);
	return open.find((l) => !l.completed && l.lastPositionSec > 0) ?? open.find((l) => !l.completed) ?? open[0] ?? null;
}

/** Locked because of the plan tier (vs. because an earlier lesson must be finished first). */
export function lockedByTier(course: Course, lesson: CourseLesson) {
	const mod = course.modules.find((m) => m.lessons.some((l) => l.id === lesson.id));
	return course.tier !== null && course.tier < Math.max(mod?.minTier ?? 1, lesson.minTier);
}

/**
 * The regular offer uses the highest tier. Student pricing is an optional second offer.
 */
export const STUDENT_PLAN_CODE = 'pelajar';
export const classPlan = <P extends { code: string; tier: number }>(plans: P[]): P | undefined =>
	plans.reduce<P | undefined>((best, p) => (p.code !== STUDENT_PLAN_CODE && (!best || p.tier > best.tier) ? p : best), undefined);

export const studentPlan = <P extends { code: string; tier: number; price: number }>(plans: P[], regular?: P) =>
	regular ? plans.find((p) => p.code === STUDENT_PLAN_CODE && p.tier === regular.tier && p.price < regular.price) : undefined;

// ── class tools (each has its own page under /learn/[slug]/…) ──

export type ToolKey = 'materi' | 'prompt' | 'gaya' | 'kamus' | 'brand' | 'unduhan' | 'checklist';

export const TOOLS: { key: ToolKey; title: string; text: string }[] = [
	{ key: 'materi', title: 'Materi', text: 'Semua modul dan pelajaran' },
	{ key: 'prompt', title: 'Prompt', text: 'Prompt siap salin untuk tiap langkah' },
	{ key: 'gaya', title: 'Gaya edit', text: 'Gaya edit siap unduh, tinggal revisi' },
	{ key: 'kamus', title: 'Kamus editing', text: 'Istilah editing dan cara memintanya ke AI' },
	{ key: 'brand', title: 'Brand kamu', text: 'Warna, font, dan caption andalanmu jadi gaya.md' },
	{ key: 'unduhan', title: 'Unduhan', text: 'Bahan latihan dan file pendukung' },
	{ key: 'checklist', title: 'Checklist', text: 'Langkah praktik yang sudah kamu kerjakan' }
];

export const toolHref = (slug: string, key: ToolKey) => `/learn/${slug}/${key}`;

/**
 * How many items a tool has in this class (null = no count to show), or false when the class doesn't
 * have it. Older API versions send no `features`: the original tools show, the newer ones stay hidden.
 */
export function toolCount(course: Course, key: ToolKey): number | null | false {
	const f = course.features;
	const n = (count: number | undefined, legacy: boolean) => (f ? (count ? count : false) : legacy ? null : false);
	switch (key) {
		case 'materi':
			return flatLessons(course).length;
		case 'prompt':
			return n(f?.promptCount, true);
		case 'gaya':
			return n(f?.styleCount, true);
		case 'kamus':
			return n(f?.glossaryCount, false);
		case 'unduhan':
			return n(f?.downloadCount, true);
		case 'checklist':
			return n(f?.checklistCount, true);
		case 'brand':
			return f?.hasBrand ? null : false;
	}
}

/** Tools living only in Perpustakaan (not in the class menu): Brand kamu. */
const LIBRARY_ONLY: ToolKey[] = ['brand'];

/** The class menu: tools this class has, except the ones that live in Perpustakaan. */
export const courseTools = (course: Course) =>
	TOOLS.filter((t) => !LIBRARY_ONLY.includes(t.key))
		.map((t) => ({ ...t, count: toolCount(course, t.key) }))
		.filter(
		(t): t is typeof t & { count: number | null } => t.count !== false
	);

/** Lesson id → title, for "Dipakai di" / "Dari" links in the library. */
export const lessonTitles = (course: Course) => Object.fromEntries(flatLessons(course).map((l) => [l.id, l.title]));

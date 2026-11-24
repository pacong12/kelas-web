import { api } from './api.js';
import { auth } from './auth.svelte.js';
import type { Course, MyCourse } from './types.js';

/**
 * Class data shared across the member area: the class being viewed (for its sidebar menu and pages),
 * and the member's classes with their `features` (for the Perpustakaan menu and pages).
 */
export const learning = $state({
	/** Slug of the class being viewed, or null outside a class */
	slug: null as string | null,
	course: null as Course | null,
	courseError: null as unknown,
	/** The member's classes, in "Kelas saya" order, with details (features, modules) */
	owned: null as Course[] | null
});

let loading: Promise<void> | null = null;
let loadedFor: string | null = null;

/** Opens a class (from /learn/[slug]/+layout); reloading the same slug keeps the current data visible. */
export function openCourse(slug: string) {
	if (learning.slug !== slug) {
		learning.slug = slug;
		learning.course = null;
	}
	learning.courseError = null;
	return api<Course>(`/courses/${slug}`).then(
		(c) => {
			if (learning.slug === slug) learning.course = c;
		},
		(err) => {
			if (learning.slug === slug) {
				learning.course = null;
				learning.courseError = err;
			}
		}
	);
}

export function closeCourse() {
	learning.slug = null;
	learning.course = null;
	learning.courseError = null;
}

/** After progress changes (lesson completed, progress reset). */
export function reloadCourse() {
	return learning.slug ? openCourse(learning.slug) : Promise.resolve();
}

/** Loads the member's classes once per session (single-flight); `force` refetches. */
export function loadOwnedCourses(force = false): Promise<void> {
	if (!auth.user) return Promise.resolve();
	// Another account signed in (or this one signed out and back in): start over
	if (loadedFor !== auth.user.id) {
		loadedFor = auth.user.id;
		learning.owned = null;
		force = true;
	}
	if (loading && !force) return loading;
	loading = api<MyCourse[]>('/courses')
		.then((list) => Promise.all(list.map((c) => api<Course>(`/courses/${c.slug}`).catch(() => null))))
		.then((details) => {
			learning.owned = details.filter((c): c is Course => c !== null);
		})
		.catch(() => {
			loading = null; // retry on the next call
		});
	return loading;
}

import { goto } from '$app/navigation';
import { auth, restoreSession } from './auth.svelte.js';
import type { Me } from './types.js';

/**
 * For pages that require login. Call inside `$effect`: it reads auth state synchronously, so the effect
 * re-runs and redirects to /login whenever the session is lost (expired, logged out in another tab…).
 */
export function requireLogin(url: { pathname: string; search: string }) {
	if (!auth.ready) {
		restoreSession();
		return;
	}
	if (!auth.user) {
		goto(`/login?next=${encodeURIComponent(url.pathname + url.search)}`, { replace: true });
	}
}

/** Where a user lands after signing in when no ?next= is given. */
export const homeFor = (user: Pick<Me, 'role'>) => (user.role === 'SUPERADMIN' ? '/admin' : '/learn');

/** For login/register pages: send already signed-in users onward. */
export async function redirectIfLoggedIn(next: string | null) {
	await restoreSession();
	if (auth.user) await goto(next ?? homeFor(auth.user), { replace: true });
}

/** Only allow internal destinations (prevents open redirects through ?next=). null = use homeFor(). */
export function safeNext(next: string | null) {
	return next && next.startsWith('/') && !next.startsWith('//') ? next : null;
}

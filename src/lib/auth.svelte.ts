import { api, refreshSession, setSessionLostHandler, setTokens } from './api.js';
import type { Me } from './types.js';

/** App auth state. `ready` = the attempt to restore the session from the refresh cookie has finished. */
export const auth = $state<{ user: Me | null; ready: boolean }>({ user: null, ready: false });

setSessionLostHandler(() => {
	auth.user = null;
});

/**
 * Keep tabs in sync. The refresh cookie is shared by every tab, so signing in or out in one tab changes
 * the session for all of them; without this, other tabs keep acting as the previous user until their
 * in-memory access token expires.
 */
type AuthEvent = 'login' | 'logout';
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('kelas-auth') : null;
const broadcast = (e: AuthEvent) => channel?.postMessage(e);

channel?.addEventListener('message', async ({ data }: MessageEvent<AuthEvent>) => {
	if (data === 'logout') {
		setTokens(null);
		auth.user = null;
	} else if (data === 'login') {
		// Pick up the new session (possibly a different account) from the shared cookie
		try {
			if (await refreshSession()) await loadMe();
			else auth.user = null;
		} catch {
			auth.user = null;
		}
	}
});

export async function loadMe() {
	auth.user = await api<Me>('/auth/me');
	return auth.user;
}

/** Called once on app start: restore the session if the refresh cookie is still valid. */
let restoring: Promise<void> | null = null;
export function restoreSession() {
	restoring ??= (async () => {
		try {
			if (await refreshSession()) await loadMe();
		} catch {
			auth.user = null;
		} finally {
			auth.ready = true;
		}
	})();
	return restoring;
}

export async function login(email: string, password: string) {
	const t = await api<{ accessToken: string; expiresIn: number }>('/auth/login', {
		body: { email, password },
		auth: false
	});
	setTokens(t);
	const me = await loadMe();
	broadcast('login');
	return me;
}

export async function logout() {
	try {
		await api('/auth/logout', { body: {}, auth: false });
	} finally {
		setTokens(null);
		auth.user = null;
		broadcast('logout');
	}
}

/** After a password change / account deletion the server revokes every session. */
export function forgetSession() {
	setTokens(null);
	auth.user = null;
	broadcast('logout');
}

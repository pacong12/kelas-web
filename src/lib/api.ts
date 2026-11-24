/**
 * HTTP client for kelas-api.
 *
 * - Access token is kept in memory only (never localStorage); the refresh token is an httpOnly cookie set by the API.
 * - A 401 on an authenticated request → refresh once (single-flight, refresh tokens are rotated) and retry.
 * - API errors are application/problem+json (RFC 9457) and are thrown as ApiError.
 */

export const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
	constructor(
		readonly status: number,
		message: string,
		readonly errors: string[] = [],
		readonly requestId: string | null = null,
		readonly retryAfter: number | null = null
	) {
		super(message);
	}
}

type Tokens = { accessToken: string; expiresIn: number };

let accessToken: string | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
let refreshing: Promise<boolean> | null = null;
/** Called when the session is truly gone (refresh failed) so auth state can be cleared. */
let onSessionLost: () => void = () => {};

export function setSessionLostHandler(fn: () => void) {
	onSessionLost = fn;
}

export function hasToken() {
	return accessToken !== null;
}

export function setTokens(t: Tokens | null) {
	clearTimeout(refreshTimer);
	accessToken = t?.accessToken ?? null;
	if (t) {
		// Refresh 30s before expiry (at least 10s from now)
		const ms = Math.max(10, t.expiresIn - 30) * 1000;
		refreshTimer = setTimeout(() => void refreshSession(), ms);
	}
}

/**
 * Run `fn` while holding a lock shared by every tab of this site. Refresh tokens are single-use, so two
 * tabs refreshing at once would send the same cookie: one gets 401 and the API clears the cookie, logging
 * both out. With the lock, the second tab waits and then sends the cookie the first tab just received.
 */
function withRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
	return typeof navigator !== 'undefined' && navigator.locks
		? navigator.locks.request('kelas-auth-refresh', fn)
		: fn();
}

/** Get a new access token using the refresh cookie. Resolves true on success. */
export function refreshSession(): Promise<boolean> {
	refreshing ??= withRefreshLock(async () => {
		try {
			const res = await fetch(`${API_BASE}/api/auth/refresh`, {
				method: 'POST',
				credentials: 'include',
				headers: { 'Content-Type': 'application/json' },
				body: '{}'
			});
			if (!res.ok) {
				setTokens(null);
				return false;
			}
			setTokens(await res.json());
			return true;
		} catch {
			return false;
		}
	}).finally(() => {
		refreshing = null;
	});
	return refreshing;
}

async function toError(res: Response): Promise<ApiError> {
	let body: { detail?: string; title?: string; errors?: string[]; requestId?: string } = {};
	try {
		body = await res.json();
	} catch {
		/* not JSON */
	}
	const retry = res.headers.get('Retry-After');
	return new ApiError(
		res.status,
		body.detail || body.title || `Terjadi kesalahan (${res.status}).`,
		Array.isArray(body.errors) ? body.errors : [],
		body.requestId ?? res.headers.get('X-Request-Id'),
		retry ? Number(retry) : null
	);
}

type Opts = { method?: string; body?: unknown; auth?: boolean };

/** Sends the request (retrying once after a token refresh on 401) and returns the successful response. */
async function request(path: string, opts: Opts): Promise<Response> {
	const { method = opts.body !== undefined ? 'POST' : 'GET', body, auth = true } = opts;

	const send = () => {
		const headers: Record<string, string> = {};
		if (body !== undefined) headers['Content-Type'] = 'application/json';
		if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
		return fetch(`${API_BASE}/api${path}`, {
			method,
			headers,
			body: body !== undefined ? JSON.stringify(body) : undefined,
			// The refresh cookie is scoped to /api/auth by its Path, so sending credentials everywhere is safe.
			credentials: 'include'
		});
	};

	let res: Response;
	try {
		res = await send();
	} catch {
		throw new ApiError(0, 'Tidak dapat terhubung ke server. Periksa koneksi internet kamu.');
	}

	// Expired or missing access token (e.g. the page loaded before the session was restored): try the
	// refresh cookie once, then give up and let the app send the user to /login
	if (res.status === 401 && auth) {
		if (await refreshSession()) {
			res = await send();
		} else {
			onSessionLost();
		}
	}

	if (!res.ok) throw await toError(res);
	return res;
}

export async function api<T = unknown>(path: string, opts: Opts = {}): Promise<T> {
	const res = await request(path, opts);
	if (res.status === 204) return undefined as T;
	const text = await res.text();
	return (text ? JSON.parse(text) : undefined) as T;
}

/**
 * Downloads a file from an endpoint that needs the bearer token (so a plain link can't be used) and
 * saves it under the server's filename, or `fallbackName`.
 */
export async function downloadFile(path: string, fallbackName: string) {
	const res = await request(path, {});
	const name = /filename="?([^";]+)"?/i.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? fallbackName;
	const url = URL.createObjectURL(await res.blob());
	const a = Object.assign(document.createElement('a'), { href: url, download: name });
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** For endpoints that return plain text (e.g. a style's .md file). */
export async function apiText(path: string): Promise<string> {
	return (await request(path, {})).text();
}

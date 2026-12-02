import { api } from '$lib/api.js';

/**
 * Affiliate referral links (`?ref=KODE`, any page). The code is checked once against the API
 * (GET /referral/:code, public) and remembered in this browser for REFERRAL_DAYS, so a visitor who
 * comes back later and buys still gets the creator's coupon at checkout. Only the code is stored;
 * the API never reveals who the creator is.
 */
export type ReferralInfo = { code: string; type: 'PERCENT' | 'FIXED'; value: number; appliesTo: 'ANY' | 'UPGRADE'; productId: string | null };

const KEY = 'framix-ref';
export const REFERRAL_DAYS = 30;
const VALID = /^[A-Z0-9_-]{3,50}$/;

/** The remembered referral code, or null (none, expired, or storage blocked). */
export function storedReferral(): string | null {
	try {
		const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { code?: string; at?: number } | null;
		if (!saved?.code || !saved.at || Date.now() - saved.at > REFERRAL_DAYS * 86_400_000) return null;
		return saved.code;
	} catch {
		return null;
	}
}

export function clearReferral() {
	try {
		localStorage.removeItem(KEY);
	} catch {
		// storage blocked: nothing was saved either
	}
}

/** Read `?ref=` from a URL; keeps the code if the API accepts it. Returns it, or null. */
export async function captureReferral(url: { searchParams: { get(name: string): string | null } }): Promise<ReferralInfo | null> {
	const code = url.searchParams.get('ref')?.trim().toUpperCase() ?? '';
	if (!VALID.test(code)) return null;
	try {
		const info = await api<ReferralInfo>(`/referral/${encodeURIComponent(code)}`, { auth: false });
		try {
			localStorage.setItem(KEY, JSON.stringify({ code: info.code, at: Date.now() }));
		} catch {
			// storage blocked: the code still works for this page (e.g. /lp reads it from the URL)
		}
		return info;
	} catch {
		return null; // unknown, inactive or ended code: keep whatever was remembered before
	}
}

/** Share link for a creator's code: the sales page for social traffic, with the class if the coupon has one. */
export function referralLink(code: string, classSlug?: string | null) {
	const url = new URL('/lp', location.origin);
	if (classSlug) url.searchParams.set('kelas', classSlug);
	url.searchParams.set('ref', code);
	return url.href;
}

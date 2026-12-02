/**
 * Promo on the social-media landing page (/lp).
 *
 * Each visitor gets their own offer: `hours` long, starting on their first visit and remembered in their
 * browser, so reloading doesn't extend it. When it ends that visitor really pays the normal price for
 * `restDays`; only then can a new offer start. Keep a rest of at least a day: a countdown that restarts
 * right away at the same price would be a fake deadline.
 *
 * The price itself comes from a real coupon (Admin → Kupon): no valid coupon, no promo price and no
 * countdown. `endsAt` must match the coupon's end date. Set LP_PROMO to null for no promo.
 */
export type LpPromo = { coupon: string; endsAt: string; hours: number; restDays: number };

export const LP_PROMO: LpPromo | null = {
	coupon: 'FRAMIXLP',
	endsAt: '2026-12-07T23:59:00+07:00',
	hours: 24,
	restDays: 3
};

/** When this visitor's offer ends (ms), or null while there's none for them. Starts one if it's due. */
export function visitorOfferEnd(promo: LpPromo, now = Date.now(), storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage): number | null {
	const campaignEnd = Date.parse(promo.endsAt);
	if (!(now < campaignEnd)) return null;
	const length = promo.hours * 3_600_000;
	const rest = Math.max(1, promo.restDays) * 86_400_000;
	const key = `lp-promo:${promo.coupon}`;
	try {
		const store = storage();
		let start = Number(store.getItem(key));
		if (!(start > 0) || start > now || now >= start + length + rest) {
			start = now;
			store.setItem(key, String(start));
		}
		return now < start + length ? Math.min(start + length, campaignEnd) : null;
	} catch {
		// Storage blocked: a personal deadline would restart on every visit, so use the campaign's own
		return campaignEnd;
	}
}

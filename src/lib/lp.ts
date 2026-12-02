/**
 * Promo on the social-media landing page (/lp).
 *
 * The displayed timer uses repeating cycles. Only the campaign end and coupon
 * validity determine when the discount ends.
 */
export type LpPromo = { coupon: string; endsAt: string; cycleHours: number };

export const LP_PROMO: LpPromo | null = {
	coupon: 'FRAMIXLP',
	endsAt: '2026-12-07T23:59:00+07:00',
	cycleHours: 8
};

export function promoCycleEnd(promo: LpPromo, now = Date.now(), storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage): number | null {
	const campaignEnd = Date.parse(promo.endsAt);
	const length = promo.cycleHours * 3_600_000;
	if (!(now < campaignEnd) || !Number.isFinite(length) || length <= 0) return null;
	const key = `lp-promo-cycle:${promo.coupon}:${promo.endsAt}:${promo.cycleHours}h`;
	let start = 0;
	try {
		const store = storage();
		start = Number(store.getItem(key));
		if (!(start > 0) || start > now) {
			start = now;
			store.setItem(key, String(start));
		}
	} catch {
		// Use a shared clock if browser storage is blocked.
		start = 0;
	}
	const elapsedCycles = Math.floor((now - start) / length);
	return Math.min(start + (elapsedCycles + 1) * length, campaignEnd);
}

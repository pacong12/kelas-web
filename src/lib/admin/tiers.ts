/**
 * "Tier minimal" in admin forms, shown as the class's own plan names instead of a bare number:
 * the lowest tier is "Semua paket", higher ones are "<plan> ke atas" (e.g. "Pro ke atas").
 */
type TierPlan = { tier: number; name: string; isActive: boolean };

const nameAt = (plans: TierPlan[], tier: number) =>
	(plans.find((p) => p.tier === tier && p.isActive) ?? plans.find((p) => p.tier === tier))?.name;

export function tierLabel(plans: TierPlan[], tier: number) {
	const lowest = Math.min(1, ...plans.map((p) => p.tier));
	if (tier <= lowest) return 'Semua paket';
	const name = nameAt(plans, tier);
	return name ? `${name} ke atas` : `Tier ${tier} ke atas`;
}

/** Choices for a tier picker; `current` is kept even when no plan has that tier any more. */
export function tierOptions(plans: TierPlan[], current?: number) {
	const tiers = new Set([1, ...plans.map((p) => p.tier), ...(current ? [current] : [])]);
	return [...tiers].sort((a, b) => a - b).map((t) => ({ value: String(t), label: tierLabel(plans, t) }));
}

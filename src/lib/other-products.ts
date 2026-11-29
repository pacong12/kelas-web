/**
 * Products sold outside the class system (packs, services, other classes), shown as cards on the
 * catalog page. Fill `href` with where each one is bought (checkout link, WhatsApp, marketplace);
 * without it the card shows "Segera hadir" and isn't clickable.
 */
export type OtherProduct = {
	title: string;
	body: string;
	/** Price label, e.g. "Rp99rb" */
	price: string;
	/** Shown before the price, e.g. "mulai" */
	pricePrefix?: string;
	icon: 'sfx' | 'template' | 'service' | 'motion';
	href?: string;
};

export const OTHER_PRODUCTS: OtherProduct[] = [
	{ title: 'Paket SFX Ngedit', body: '1.824 SFX + 32 musik latar', price: 'Rp99rb', icon: 'sfx' },
	{ title: 'Paket Template Ngedit', body: 'Template CapCut siap pakai', price: 'Rp99rb', icon: 'template' },
	{ title: 'Jasa Edit', body: 'Kirim RAW, jadi maksimal 8 jam', price: 'Rp99rb', pricePrefix: 'mulai', icon: 'service' },
	{ title: 'Kelas UI Motion Graphic', body: 'Screenshot jadi video promo lewat chat', price: 'Rp249rb', icon: 'motion' }
];

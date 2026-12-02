import BookOpenIcon from '@lucide/svelte/icons/book-open';
import FileVideoIcon from '@lucide/svelte/icons/file-video';
import ImageIcon from '@lucide/svelte/icons/image';
import MusicIcon from '@lucide/svelte/icons/music';
import PackageIcon from '@lucide/svelte/icons/package';
import ScissorsIcon from '@lucide/svelte/icons/scissors';
import SparklesIcon from '@lucide/svelte/icons/sparkles';
import ZapIcon from '@lucide/svelte/icons/zap';

/**
 * Products sold outside the class system (packs, services), managed in Admin → Produk lain.
 * Without `href` the card shows "Segera hadir" and isn't clickable.
 */
/** LINK = card links elsewhere (or "Segera hadir"); DOWNLOAD = files after payment; SERVICE = done by the team, needs a brief */
export type OtherProductKind = 'LINK' | 'DOWNLOAD' | 'SERVICE';

export type OtherProduct = {
	id: string;
	kind?: OtherProductKind;
	/** Set for DOWNLOAD / SERVICE: the product page is /produk/{slug} */
	slug?: string | null;
	coverUrl?: string | null;
	title: string;
	description: string;
	price: number;
	compareAtPrice: number | null;
	/** Shows "mulai" before the price */
	startsFrom: boolean;
	icon: string;
	href: string | null;
};

/** GET /other-products/:slug */
export type OtherProductDetail = OtherProduct & {
	longDescription: string | null;
	files: { id: string; title: string; sizeBytes: number | null }[];
};

export const KIND_LABEL: Record<OtherProductKind, string> = { LINK: 'Tautan', DOWNLOAD: 'Unduhan', SERVICE: 'Jasa' };

/** Sold here (checkout + "Produk saya") rather than through an outside link */
export const isPurchasable = (p: Pick<OtherProduct, 'kind' | 'slug'>) => !!p.kind && p.kind !== 'LINK' && !!p.slug;

/** Where the card goes: its product page when it's sold here, else the outside link (null = "Segera hadir") */
export const otherProductHref = (p: Pick<OtherProduct, 'kind' | 'slug' | 'href'>) => (isPurchasable(p) ? `/produk/${p.slug}` : p.href);

/** The icons kelas-api accepts (OTHER_PRODUCT_ICONS) */
export const OTHER_PRODUCT_ICONS = [
	{ id: 'sfx', label: 'Musik / SFX', icon: MusicIcon },
	{ id: 'template', label: 'Template video', icon: FileVideoIcon },
	{ id: 'service', label: 'Jasa edit', icon: ScissorsIcon },
	{ id: 'motion', label: 'Motion', icon: ZapIcon },
	{ id: 'image', label: 'Gambar / preset', icon: ImageIcon },
	{ id: 'book', label: 'E-book', icon: BookOpenIcon },
	{ id: 'sparkles', label: 'AI / prompt', icon: SparklesIcon },
	{ id: 'package', label: 'Paket', icon: PackageIcon }
] as const;

export const otherProductIcon = (id: string) => OTHER_PRODUCT_ICONS.find((x) => x.id === id)?.icon ?? PackageIcon;

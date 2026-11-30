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
export type OtherProduct = {
	id: string;
	title: string;
	description: string;
	price: number;
	compareAtPrice: number | null;
	/** Shows "mulai" before the price */
	startsFrom: boolean;
	icon: string;
	href: string | null;
};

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

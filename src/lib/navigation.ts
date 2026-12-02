import BookOpenIcon from '@lucide/svelte/icons/book-open';
import FilmIcon from '@lucide/svelte/icons/film';
import GraduationCapIcon from '@lucide/svelte/icons/graduation-cap';
import KeyRoundIcon from '@lucide/svelte/icons/key-round';
import LayoutDashboardIcon from '@lucide/svelte/icons/layout-dashboard';
import LibraryIcon from '@lucide/svelte/icons/library';
import HandCoinsIcon from '@lucide/svelte/icons/hand-coins';
import ReceiptIcon from '@lucide/svelte/icons/receipt';
import ScissorsIcon from '@lucide/svelte/icons/scissors';
import ScrollTextIcon from '@lucide/svelte/icons/scroll-text';
import ShieldIcon from '@lucide/svelte/icons/shield';
import ShoppingBagIcon from '@lucide/svelte/icons/shopping-bag';
import TicketPercentIcon from '@lucide/svelte/icons/ticket-percent';
import PackageIcon from '@lucide/svelte/icons/package';
import UserCogIcon from '@lucide/svelte/icons/user-cog';
import UsersIcon from '@lucide/svelte/icons/users';
import BadgePercentIcon from '@lucide/svelte/icons/badge-percent';
import type { Component } from 'svelte';

export type NavItem = {
	title: string;
	href: string;
	icon: Component;
	/** Only active on the exact path (for items whose sub-paths belong to sibling items). */
	exact?: boolean;
	/** Other path prefixes that belong to this item (e.g. the catalog owns /courses and /checkout). */
	also?: string[];
	/** Count shown at the end of the item */
	badge?: number | null;
};
export type NavGroup = { label: string; items: NavItem[] };
export type NavArea = { name: string; home: string; groups: NavGroup[] };

export const memberNav: NavArea = {
	name: 'Member',
	home: '/learn',
	groups: [
		{
			label: 'Belajar',
			items: [
				{ title: 'Kelas saya', href: '/learn', icon: GraduationCapIcon },
				{ title: 'Produk saya', href: '/produk-saya', icon: ShoppingBagIcon },
				{ title: 'Katalog', href: '/courses', icon: LibraryIcon, also: ['/checkout'] }
			]
		},
		{
			label: 'Akun',
			items: [
				{ title: 'Profil & keamanan', href: '/account', icon: UserCogIcon, exact: true },
				{ title: 'Afiliasi', href: '/affiliate', icon: BadgePercentIcon },
				{ title: 'Riwayat pembelian', href: '/account/orders', icon: ReceiptIcon },
				{ title: 'Data pribadi', href: '/account/privacy', icon: ShieldIcon }
			]
		}
	]
};

/** Mirrors the kelas-api /api/admin/* modules. */
export const adminNav: NavArea = {
	name: 'Admin',
	home: '/admin',
	groups: [
		{
			label: 'Ringkasan',
			items: [{ title: 'Dashboard', href: '/admin', icon: LayoutDashboardIcon, exact: true }]
		},
		{
			label: 'Konten',
			items: [
				{ title: 'Kelas', href: '/admin/products', icon: BookOpenIcon },
				{ title: 'Media', href: '/admin/media', icon: FilmIcon }
			]
		},
		{
			label: 'Penjualan',
			items: [
				{ title: 'Order', href: '/admin/orders', icon: ReceiptIcon },
				{ title: 'Kupon', href: '/admin/coupons', icon: TicketPercentIcon },
				{ title: 'Afiliasi', href: '/admin/affiliates', icon: HandCoinsIcon },
				{ title: 'Bundel promo', href: '/admin/bundles', icon: PackageIcon },
				{ title: 'Produk lain', href: '/admin/other-products', icon: ShoppingBagIcon },
				{ title: 'Pesanan jasa', href: '/admin/service-orders', icon: ScissorsIcon }
			]
		},
		{
			label: 'Pengguna',
			items: [
				{ title: 'Pengguna', href: '/admin/users', icon: UsersIcon },
				{ title: 'Enrollment', href: '/admin/enrollments', icon: KeyRoundIcon }
			]
		},
		{
			label: 'Sistem',
			items: [{ title: 'Audit log', href: '/admin/audit-logs', icon: ScrollTextIcon }]
		}
	]
};

const under = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

export function isActive(item: NavItem, pathname: string) {
	if (item.also?.some((p) => under(pathname, p))) return true;
	return item.exact ? pathname === item.href : under(pathname, item.href);
}

/** The nav item for the current page (longest matching href wins). */
export function currentItem(area: NavArea, pathname: string) {
	return area.groups
		.flatMap((g) => g.items)
		.filter((i) => isActive(i, pathname))
		.sort((a, b) => b.href.length - a.href.length)[0];
}

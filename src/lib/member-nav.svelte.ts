import BookAIcon from '@lucide/svelte/icons/book-a';
import DownloadIcon from '@lucide/svelte/icons/download';
import ListChecksIcon from '@lucide/svelte/icons/list-checks';
import ListVideoIcon from '@lucide/svelte/icons/list-video';
import MessageSquareTextIcon from '@lucide/svelte/icons/message-square-text';
import PaletteIcon from '@lucide/svelte/icons/palette';
import SwatchBookIcon from '@lucide/svelte/icons/swatch-book';
import type { Component } from 'svelte';
import { auth } from './auth.svelte.js';
import { learning } from './learning.svelte.js';
import { toolCount, type ToolKey } from './learn.js';
import { memberNav, type NavArea, type NavGroup } from './navigation.js';

export const TOOL_ICONS: Record<ToolKey, Component> = {
	materi: ListVideoIcon,
	prompt: MessageSquareTextIcon,
	gaya: PaletteIcon,
	kamus: BookAIcon,
	brand: SwatchBookIcon,
	unduhan: DownloadIcon,
	checklist: ListChecksIcon
};

/** Tools gathered across all the member's classes (no need to open a class to grab a style). */
export type LibraryKey = 'gaya' | 'brand' | 'prompt' | 'unduhan';
export const LIBRARY: { key: LibraryKey; title: string; text: string }[] = [
	{ key: 'gaya', title: 'Gaya edit', text: 'Semua gaya edit dari kelasmu, siap unduh' },
	{ key: 'brand', title: 'Brand kamu', text: 'Warna, font, dan caption andalanmu jadi gaya.md' },
	{ key: 'prompt', title: 'Prompt', text: 'Semua prompt dari kelasmu, siap salin' },
	{ key: 'unduhan', title: 'Unduhan', text: 'Semua file pendukung dari kelasmu' }
];

export const libraryHref = (key: string) => `/library/${key}`;

/** Total count of a tool over the member's classes; false when none of them has it. */
export function libraryCount(key: ToolKey): number | null | false {
	const counts = (learning.owned ?? []).map((c) => toolCount(c, key)).filter((n) => n !== false);
	if (!counts.length) return false;
	return counts.every((n) => typeof n === 'number') ? (counts as number[]).reduce((a, b) => a + b, 0) : null;
}

/**
 * The member sidebar: Belajar, Perpustakaan (when any class has library content), then Akun. A class's
 * own tools are navigated inside the class (ClassNav). Reactive: read it inside markup or $derived.
 */
export function memberArea(): NavArea {
	const [belajar, baseAkun] = memberNav.groups;
	const akun: NavGroup = { ...baseAkun, items: [...baseAkun.items] };
	const groups: NavGroup[] = [belajar];
	if (auth.user?.role !== 'AFFILIATE') akun.items = akun.items.filter((item) => item.href !== '/affiliate');

	const library = LIBRARY.map((l) => ({ ...l, count: libraryCount(l.key) })).filter((l) => l.count !== false);
	if (library.length) {
		groups.push({
			label: 'Perpustakaan',
			items: library.map((l) => ({
				title: l.title,
				href: libraryHref(l.key),
				icon: TOOL_ICONS[l.key],
				badge: l.count || null
			}))
		});
	}

	groups.push(akun);
	return { ...memberNav, groups };
}

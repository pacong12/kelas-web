import { toast } from 'svelte-sonner';
import { api } from '$lib/api.js';

/**
 * Moves item `i` by one place and saves the full new order (kelas-api's PUT …/order { ids }).
 * `set` receives the new list right away and the old one again if saving fails.
 */
export async function reorder<T extends { id: string }>(list: T[], i: number, by: -1 | 1, url: string, set: (l: T[]) => void) {
	const next = [...list];
	[next[i], next[i + by]] = [next[i + by], next[i]];
	set(next);
	try {
		await api(url, { method: 'PUT', body: { ids: next.map((x) => x.id) } });
	} catch (err) {
		set(list);
		toast.error(err instanceof Error ? err.message : 'Gagal menyimpan urutan.');
	}
}

import { getContext, setContext } from 'svelte';
import { api, ApiError } from '$lib/api.js';
import type { AdminModule, AdminProduct } from './types.js';

/** The class being managed under /admin/products/[id]/…, shared by its tabs. */
export class ProductState {
	product = $state<AdminProduct | null>(null);
	error = $state<unknown>(null);

	/** Lessons of this class in curriculum order, for "used in lesson" pickers (loaded on demand) */
	lessons = $state<{ id: string; title: string; module: string }[] | null>(null);

	constructor(readonly id: string) {}

	loadLessons(force = false) {
		if (this.lessons && !force) return;
		api<AdminModule[]>(`/admin/products/${this.id}/modules`).then(
			(mods) => (this.lessons = mods.flatMap((m) => m.lessons.map((l) => ({ id: l.id, title: l.title, module: m.title })))),
			() => (this.lessons = [])
		);
	}

	/** No single-product endpoint: the list is small, so pick it from there. */
	async load() {
		try {
			const list = await api<AdminProduct[]>('/admin/products');
			this.product = list.find((p) => p.id === this.id) ?? null;
			this.error = this.product ? null : new ApiError(404, 'Kelas tidak ditemukan.');
		} catch (err) {
			this.error = err;
		}
	}
}

const KEY = Symbol('admin-product');
export const setProductState = (s: ProductState) => setContext(KEY, s);
export const getProductState = () => getContext<ProductState>(KEY);

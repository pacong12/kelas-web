import type { BundleItem } from '$lib/types.js';

/** Helpers over bundle items, which are either a class at a plan or a downloadable produk lain. */
export const isCourseItem = (i: BundleItem): i is Extract<BundleItem, { product: unknown }> => i.kind !== 'OTHER';
export const itemSlug = (i: BundleItem) => (isCourseItem(i) ? i.product.slug : i.otherProduct.slug);
export const itemTitle = (i: BundleItem) => (isCourseItem(i) ? i.product.title : i.otherProduct.title);
export const itemPrice = (i: BundleItem) => (isCourseItem(i) ? i.plan.price : i.otherProduct.price);
export const itemCover = (i: BundleItem) => (isCourseItem(i) ? i.product.coverUrl : i.otherProduct.coverUrl);
export const itemHref = (i: BundleItem) => (isCourseItem(i) ? `/courses/${i.product.slug}` : `/produk/${i.otherProduct.slug}`);
/** e.g. "2 kelas + 1 unduhan" */
export function bundleSummary(items: BundleItem[]) {
	const classes = items.filter(isCourseItem).length;
	const others = items.length - classes;
	return [classes && `${classes} kelas`, others && `${others} unduhan`].filter(Boolean).join(' + ');
}

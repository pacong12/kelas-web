/** Same rule as kelas-api's DTOs: lowercase words joined by single hyphens. */
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugify = (s: string) =>
	s
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 80);

export const slugError = (s: string) =>
	!s ? 'Wajib diisi.' : SLUG.test(s) ? null : 'Huruf kecil, angka, dan tanda hubung saja (mis. kelas-editing).';

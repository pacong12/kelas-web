import type { Reroute } from '@sveltejs/kit/hooks';

/**
 * kelas-api emails (and the default DOKU return URL) link to Indonesian paths (see kelas-api README). Map them onto the English routes
 * so those links keep working without touching the backend. The query string (?token=…) is preserved.
 */
const LEGACY_PATHS: Record<string, string> = {
	'/masuk': '/login',
	'/lupa-password': '/forgot-password',
	'/atur-password': '/set-password',
	'/verifikasi-email': '/verify-email',
	// Short Indonesian alias for the catalog
	'/kelas': '/courses',
	// Default DOKU return page in kelas-api's .env.example (CHECKOUT_RETURN_URL)
	'/checkout/selesai': '/checkout/complete'
};

export const reroute: Reroute = ({ url }) => LEGACY_PATHS[url.pathname];

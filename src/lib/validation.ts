/**
 * Client-side checks for fields whose server-side (class-validator) messages are still in English.
 * They catch what the browser's own validation lets through, e.g. "a@b" passes `type="email"` but the
 * API's IsEmail rejects it because there is no top-level domain.
 */

export function emailError(email: string): string | null {
	const v = email.trim();
	if (!v) return 'Email wajib diisi.';
	if (v.length > 200) return 'Email terlalu panjang.';
	// local@label(.label)*.tld — the TLD must be letters (or punycode), like the API's IsEmail
	const shape = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(v);
	const tld = /\.(\p{L}{2,}|xn--[a-z0-9-]+)$/iu.test(v);
	if (!shape || !tld) return 'Format email belum benar, contoh: nama@domain.com.';
	return null;
}

export function nameError(name: string): string | null {
	const v = name.trim();
	if (!v) return 'Nama wajib diisi.';
	if (v.length > 120) return 'Nama maksimal 120 karakter.';
	return null;
}

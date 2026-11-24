/**
 * Client-side mirror of kelas-api `src/auth/password-policy.ts`, for live feedback while typing.
 * The server stays the authority: keep these rules (and COMMON_WORDS) in sync when the backend changes.
 */

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 200;

const COMMON = new Set([
	'password', 'passw', 'pass', 'qwerty', 'qwertyuiop', 'asdf', 'asdfgh', 'zxcvbn', 'abc', 'abcd', 'abcdef', 'abcdefg',
	'admin', 'administrator', 'root', 'user', 'login', 'welcome', 'letmein', 'iloveyou', 'monkey', 'dragon', 'master',
	'sunshine', 'princess', 'football', 'baseball', 'superman', 'batman', 'trustno', 'secret', 'changeme', 'default',
	'sayang', 'sayangku', 'cinta', 'cintaku', 'bismillah', 'indonesia', 'jakarta', 'rahasia', 'katasandi', 'sandi',
	'kelas', 'kelasonline', 'belajar', 'merdeka', 'garuda', 'persija', 'persib', 'anjing', 'kucing', 'test', 'tes'
]);

export type PasswordRule = {
	label: string;
	ok: boolean;
	/** Basic requirements are always listed; the rest only appear once they are broken. */
	basic: boolean;
};

/** Name / email local part words (≥ 4 chars) the password must not contain. */
function personalParts(owner: { email?: string | null; name?: string | null }) {
	return [(owner.email ?? '').split('@')[0], ...(owner.name ?? '').split(/\s+/)]
		.flatMap((s) => s.toLowerCase().split(/[^\p{L}\d]+/u))
		.filter((s) => s.length >= 4);
}

export function passwordRules(pw: string, owner: { email?: string | null; name?: string | null } = {}): PasswordRule[] {
	const letters = pw.toLowerCase().replace(/[^\p{L}]/gu, '');
	const lower = pw.toLowerCase();
	const parts = personalParts(owner);
	return [
		{ label: `Minimal ${PASSWORD_MIN} karakter`, ok: pw.length >= PASSWORD_MIN, basic: true },
		{ label: 'Huruf besar (A–Z)', ok: /\p{Lu}/u.test(pw), basic: true },
		{ label: 'Huruf kecil (a–z)', ok: /\p{Ll}/u.test(pw), basic: true },
		{ label: 'Angka (0–9)', ok: /\d/.test(pw), basic: true },
		{ label: 'Simbol (mis. ! @ # ? -)', ok: /[^\p{L}\d\s]/u.test(pw), basic: true },
		{ label: `Maksimal ${PASSWORD_MAX} karakter`, ok: pw.length <= PASSWORD_MAX, basic: false },
		{ label: 'Tanpa spasi di awal atau akhir', ok: pw === pw.trim(), basic: false },
		{ label: 'Tanpa karakter yang sama 4 kali berturut-turut', ok: !/(.)\1{3}/u.test(pw), basic: false },
		{
			label: 'Bukan kata umum yang hanya ditambah angka/simbol',
			ok: !(pw.length >= PASSWORD_MIN && (COMMON.has(letters) || letters.length < 3)),
			basic: false
		},
		{ label: 'Tidak memuat nama atau email kamu', ok: !parts.some((s) => lower.includes(s)), basic: false }
	];
}

export const isStrongPassword = (pw: string, owner?: { email?: string | null; name?: string | null }) =>
	passwordRules(pw, owner).every((r) => r.ok);

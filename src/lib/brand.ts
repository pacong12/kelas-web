import type { BrandProfile } from './types.js';

/** Options for the "Brand kamu" form, and the gaya.md it produces (same layout as the class's template). */

export const IMPRESSIONS = ['hangat', 'tegas', 'lucu', 'mewah', 'bersih', 'energik', 'tenang', 'terpercaya'];
export const MAX_IMPRESSIONS = 3;

export const COLOR_PRESETS: { name: string; caption: string; accent: string; box: string }[] = [
	{ name: 'Kopi', caption: '#FFF6EA', accent: '#F2B544', box: '#4A3426' },
	{ name: 'Laut', caption: '#FFFFFF', accent: '#38BDF8', box: '#0C4A6E' },
	{ name: 'Hutan', caption: '#F7FBEF', accent: '#A3E635', box: '#1F3A2B' },
	{ name: 'Tegas', caption: '#FFFFFF', accent: '#EF4444', box: '#111111' },
	{ name: 'Pastel', caption: '#17161C', accent: '#F0609A', box: '#F3F0FF' },
	{ name: 'Klasik', caption: '#111111', accent: '#1D4ED8', box: '#FFFFFF' }
];

export const CAPTION_FONTS = ['Anton', 'Bebas Neue', 'Poppins', 'Space Grotesk', 'Inter Tight', 'Playfair Display', 'Caveat'];

export const CAPTION_STYLES = [
	{ value: 'Kata per kata', hint: 'satu kata muncul bergantian, besar di tengah' },
	{ value: 'Dua tingkat', hint: 'kata pengantar kecil + kata kunci besar' },
	{ value: 'Kalimat dalam pil', hint: 'satu frasa di kapsul, kata kunci diberi warna aksen' },
	{ value: 'Karaoke', hint: 'satu baris utuh, kata yang sedang diucapkan disorot' }
];

export const TRANSITIONS = [
	{ value: 'Whip', hint: 'geser cepat + blur' },
	{ value: 'Zoom potong', hint: 'punch-in di jump cut' },
	{ value: 'Potong langsung', hint: 'cut tanpa efek' },
	{ value: 'Slide', hint: 'klip baru masuk dari samping' },
	{ value: 'Kedip putih', hint: 'flash singkat di pergantian topik' },
	{ value: 'Glitch', hint: 'patah-patah sekejap, untuk konten teknologi' }
];

export const SFX = [
	{ value: 'Whoosh', hint: 'transisi' },
	{ value: 'Pop', hint: 'caption/stiker muncul' },
	{ value: 'Ding', hint: 'angka atau fakta penting' },
	{ value: 'Typing', hint: 'teks diketik di layar' },
	{ value: 'Riser', hint: 'menjelang momen penting' },
	{ value: 'Boom', hint: 'kata kunci besar muncul' }
];
export const MAX_PICKS = 6;

export const MUSIC = ['Pelan (lo-fi)', 'Ceria (upbeat)', 'Sinematik', 'Tanpa musik'];

export const HEX = /^#[0-9A-Fa-f]{6}$/;

const or = (v: string | undefined, placeholder: string) => v?.trim() || placeholder;
const withHint = (list: { value: string; hint: string }[], v: string) => {
	const o = list.find((x) => x.value === v);
	return o ? `${v}: ${o.hint}` : v;
};

/** The gaya.md file the member puts in their project folder; the AI reads it before every edit. */
export function brandMarkdown(b: BrandProfile): string {
	const c = b.colors ?? {};
	const out: string[] = [];
	const section = (title: string, lines: string[]) => out.push('', `## ${title}`, ...lines.map((l) => `- ${l}`));

	out.push(
		`# Gaya edit: ${or(b.brandName, '[nama brand/akun]')}`,
		'',
		'Claude, baca file ini sebelum mengedit video apa pun di folder ini, lalu pakai aturannya di setiap video.'
	);
	section('Brand', [
		`Nama: ${or(b.brandName, '[nama brand/akun]')}`,
		`Jualan: ${or(b.sells, '[produk/jasa]')}`,
		`Penonton: ${or(b.audience, '[siapa yang menonton]')}`,
		...(b.impressions?.length ? [`Kesan: ${b.impressions.join(', ')}`] : [])
	]);
	section('Warna', [
		`Teks caption: ${or(c.caption, '[#RRGGBB]')}`,
		`Aksen (kata kunci, stiker, sorotan): ${or(c.accent, '[#RRGGBB]')}`,
		`Kotak/latar teks: ${or(c.box, '[#RRGGBB]')}`
	]);
	const style = CAPTION_STYLES.find((s) => s.value === b.captionStyle);
	section('Caption', [
		`Font: ${b.captionFont ? `${b.captionFont} (Google Fonts)` : '[nama font]'}`,
		`Gaya: ${style ? `${style.value.toLowerCase()}: ${style.hint}` : or(b.captionStyle, '[gaya caption]')}`,
		'Posisi: tengah, di bawah wajah, jangan menutupi wajah',
		'Tahan tiap caption minimal 0,6 detik'
	]);
	if (b.transitions?.length) {
		section('Transisi', [
			...b.transitions.map((t) => withHint(TRANSITIONS, t)),
			'Satu transisi di tiap pergantian klip, jangan ditumpuk'
		]);
	}
	if (b.sfx?.length) {
		section('SFX andalan', [
			...b.sfx.map((s) => withHint(SFX, s)),
			'Ambil dari folder sfx/. Maksimal 2 SFX berbunyi bersamaan'
		]);
	}
	if (b.music?.trim()) {
		section('Musik', [b.music === 'Tanpa musik' ? 'Tanpa musik latar' : `${b.music.trim()}, volume turun saat ada yang bicara`]);
	}
	if (b.closingCta?.trim()) section('Penutup', [`Ajakan: "${b.closingCta.trim()}"`]);
	section('Hindari', ['warna dan font di luar file ini', ...(b.avoid?.trim() ? [b.avoid.trim()] : [])]);
	section('Teknis', ['Reels 1080×1920, 60 fps, loudness akhir -14 LUFS', 'Tunjukkan preview dulu sebelum render final']);
	return out.join('\n') + '\n';
}

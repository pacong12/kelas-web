const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

export const rupiah = (n: number | null | undefined) => (n == null ? '-' : idr.format(n));

/** 3725 → "1 j 2 m"; 300 → "5 m" (Indonesian units) */
export function duration(sec: number | null | undefined) {
	if (!sec) return '';
	const h = Math.floor(sec / 3600);
	const m = Math.round((sec % 3600) / 60);
	if (h) return m ? `${h} j ${m} m` : `${h} j`;
	return `${Math.max(1, m)} m`;
}

/** Player-style duration: 125 → "2:05" */
export function clock(sec: number | null | undefined) {
	if (!sec) return '';
	const h = Math.floor(sec / 3600);
	const m = Math.floor((sec % 3600) / 60);
	const s = Math.floor(sec % 60);
	const mm = h ? String(m).padStart(2, '0') : String(m);
	return `${h ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

const dt = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
const d = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' });

export const dateTime = (s: string | null | undefined) => (s ? dt.format(new Date(s)) : '-');
export const date = (s: string | null | undefined) => (s ? d.format(new Date(s)) : '-');

export function fileSize(bytes: number | null | undefined) {
	if (!bytes) return '';
	const units = ['B', 'KB', 'MB', 'GB'];
	let i = 0;
	let n = bytes;
	while (n >= 1024 && i < units.length - 1) {
		n /= 1024;
		i++;
	}
	return `${n.toFixed(n >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export const ORDER_STATUS: Record<string, { label: string; tone: 'ok' | 'warn' | 'bad' | 'muted' }> = {
	PENDING: { label: 'Menunggu pembayaran', tone: 'warn' },
	PAID: { label: 'Lunas', tone: 'ok' },
	EXPIRED: { label: 'Kedaluwarsa', tone: 'muted' },
	FAILED: { label: 'Gagal', tone: 'bad' },
	REFUNDED: { label: 'Dikembalikan', tone: 'muted' }
};

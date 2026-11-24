# kelas-web

Frontend platform kelas online: katalog, halaman jual, checkout DOKU, area belajar member, perpustakaan (prompt, gaya edit, kamus, Brand kamu, unduhan), dan panel admin. Backend-nya [kelas-api](https://github.com/pacong12/backend-class).

SvelteKit (SPA, `adapter-static`) · Svelte 5 · Tailwind CSS v4 · shadcn-svelte.

## Menjalankan

```sh
npm install
npm run dev        # http://localhost:5173, /api diteruskan ke http://localhost:3000
```

Backend lain: `API_PROXY_TARGET=http://host:port npm run dev`.

## Build & deploy

```sh
VITE_API_URL=https://api.domain-anda.com npm run build   # hasil di build/
```

`build/` berisi situs statis dengan `index.html` sebagai fallback: atur hosting agar semua path yang tidak ditemukan dilayani `index.html`. Kosongkan `VITE_API_URL` bila API disajikan di domain yang sama (`/api`).

## Perintah lain

- `npm run check`: type-check (svelte-check)
- `npm run seed:member`: beri akun member uji akses kelas demo + progres contoh (lihat isi skrip untuk variabel env)
- `npm run seed:youtube`: pasang video YouTube dummy ke semua pelajaran kelas demo

## Struktur

- `src/routes/(site)`: katalog, halaman jual, checkout, halaman bayar & status, login/daftar
- `src/routes/(member)`: kelas saya, halaman kelas & alatnya, pelajaran, perpustakaan, akun
- `src/routes/admin`: dashboard, kelas (kurikulum & perpustakaan), media, order, kupon, pengguna, enrollment, log audit
- `src/lib/components/ui`: komponen shadcn-svelte (jangan diubah manual; tambah lewat `npx shadcn-svelte add`)

Struktur kode berbahasa Inggris; teks antarmuka berbahasa Indonesia.

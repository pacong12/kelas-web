<script lang="ts">
	import BrandMark from '$lib/components/brand-mark.svelte';

	/** Footer for public pages seen by guests (signed-in visitors browse inside the sidebar shell). */
	const year = new Date().getFullYear();

	const COLUMNS = [
		{
			title: 'Belajar',
			links: [
				{ href: '/#katalog', label: 'Semua kelas' },
				{ href: '/#cara-kerja', label: 'Cara kerja' },
				{ href: '/#faq', label: 'FAQ' }
			]
		},
		{
			title: 'Akun',
			links: [
				{ href: '/login', label: 'Masuk' },
				{ href: '/register', label: 'Daftar' },
				{ href: '/forgot-password', label: 'Lupa password' }
			]
		}
	];
</script>

<footer class="border-border border-t">
	<div class="mx-auto grid max-w-6xl gap-12 px-4 py-16 md:grid-cols-[1.4fr_1fr_1fr]">
		<div class="flex flex-col gap-4">
			<BrandMark />
			<p class="max-w-xs text-lg font-semibold tracking-tight">Ngedit video, cukup lewat obrolan.</p>
			<p class="text-muted-foreground max-w-xs text-sm leading-relaxed">
				Kelas ngedit video pakai AI: dari video mentah sampai siap upload, tanpa CapCut dan tanpa coding.
			</p>
		</div>
		{#each COLUMNS as col (col.title)}
			<nav aria-label={col.title} class="flex flex-col gap-3">
				<p class="eyebrow mb-1">{col.title}</p>
				{#each col.links as link (link.href)}
					<a href={link.href} class="text-muted-foreground hover:text-foreground w-fit text-sm transition-colors">{link.label}</a>
				{/each}
			</nav>
		{/each}
	</div>
	<div class="border-border border-t">
		<div class="text-muted-foreground mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-6 text-xs">
			<span>© {year} framix</span>
			<span>Nama alat dan logo pihak lain adalah milik pemiliknya masing-masing.</span>
		</div>
	</div>
</footer>

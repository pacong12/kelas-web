<script lang="ts">
	import Logo from '$lib/components/logo.svelte';

	/** Footer for public pages seen by guests (signed-in visitors browse inside the sidebar shell). */
	const year = new Date().getFullYear();
</script>

<footer class="bg-bh-ink text-bh-paper mt-24 dark:bg-black">
	<div class="bh-stripe h-2" aria-hidden="true"></div>
	<div class="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 md:flex-row md:items-end md:justify-between">
		<div class="flex flex-col gap-3">
			<a href="/" class="flex items-center gap-3" aria-label="framix — beranda">
				<Logo class="size-10" />
				<span class="font-display text-3xl font-bold tracking-tight" aria-hidden="true">framix</span>
			</a>
			<p class="text-bh-paper/70 max-w-sm text-sm">Kelas ngedit video pakai AI. Dari video mentah sampai siap upload, cukup lewat chat.</p>
		</div>
		<nav aria-label="Tautan footer" class="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
			<a href="/#katalog" class="decoration-bh-yellow decoration-2 underline-offset-4 hover:underline">Katalog</a>
			<a href="/login" class="decoration-bh-yellow decoration-2 underline-offset-4 hover:underline">Masuk</a>
			<a href="/register" class="decoration-bh-yellow decoration-2 underline-offset-4 hover:underline">Daftar</a>
		</nav>
	</div>
	<div class="border-bh-paper/15 border-t">
		<p class="text-bh-paper/60 mx-auto max-w-6xl px-4 py-4 text-xs">© {year} framix</p>
	</div>
</footer>

<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import PackageIcon from '@lucide/svelte/icons/package';
	import { Button } from '$lib/components/ui/button/index.js';
	import { rupiah } from '$lib/format.js';
	import type { CatalogBundle } from '$lib/types.js';

	/**
	 * A second offer next to the class's own buy button: a promo bundle that includes the class
	 * (e.g. "Paket Pelajar"). `price` overrides the bundle price, e.g. after a referral coupon.
	 */
	let { bundle, price = bundle.price, coupon, compact = false }: { bundle: CatalogBundle; price?: number; coupon?: string; compact?: boolean } =
		$props();
	const href = $derived(`/checkout?bundle=${encodeURIComponent(bundle.slug)}${coupon ? `&coupon=${encodeURIComponent(coupon)}` : ''}`);
</script>

{#if compact}
	<a {href} class="group flex min-h-14 w-full items-center gap-2.5 rounded-xl border border-[#141414]/15 bg-[#f2e9dc] px-3 py-2.5 text-[#141414] shadow-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current">
		<PackageIcon class="size-5 shrink-0 text-[#1e3f8f]" aria-hidden="true" />
		<span class="min-w-0 flex-1 truncate text-sm leading-tight font-semibold">{bundle.title}</span>
		<span class="shrink-0 text-base font-bold tabular-nums">{rupiah(price)}</span>
		<ArrowRightIcon class="size-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
	</a>
{:else}
	<div class="bg-card text-card-foreground border-border flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5">
		<div class="min-w-0">
			<p class="text-sm font-semibold">{bundle.title}</p>
			<p class="text-2xl font-bold tabular-nums">{rupiah(price)}</p>
			<p class="text-muted-foreground mt-1 text-sm">
				{bundle.items.length > 1 ? `${bundle.items.length} kelas sekaligus` : 'Akses kelas ini'} · akses selamanya
			</p>
		</div>
		<Button variant="outline" {href}>Pilih {bundle.title}</Button>
	</div>
{/if}

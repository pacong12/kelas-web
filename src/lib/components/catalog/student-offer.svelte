<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import GraduationCapIcon from '@lucide/svelte/icons/graduation-cap';
	import { Button } from '$lib/components/ui/button/index.js';
	import { rupiah } from '$lib/format.js';
	import { STUDENT_PLAN_CODE } from '$lib/learn.js';

	let { slug, price, coupon, compact = false }: { slug: string; price: number; coupon?: string; compact?: boolean } = $props();
	const href = $derived(`/checkout?course=${encodeURIComponent(slug)}&plan=${STUDENT_PLAN_CODE}${coupon ? `&coupon=${encodeURIComponent(coupon)}` : ''}`);
</script>

{#if compact}
	<a {href} class="group flex min-h-14 w-full items-center gap-2.5 rounded-xl border border-[#141414]/15 bg-[#f2e9dc] px-3 py-2.5 text-[#141414] shadow-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current">
		<GraduationCapIcon class="size-5 shrink-0 text-[#1e3f8f]" aria-hidden="true" />
		<span class="min-w-0 flex-1 text-sm leading-tight font-semibold">Paket Pelajar</span>
		<span class="shrink-0 text-base font-bold tabular-nums">{rupiah(price)}</span>
		<ArrowRightIcon class="size-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
	</a>
{:else}
	<div class="bg-card text-card-foreground border-border flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5">
		<div>
			<p class="text-sm font-semibold">Paket Pelajar</p>
			<p class="text-2xl font-bold tabular-nums">{rupiah(price)}</p>
			<p class="text-muted-foreground mt-1 text-sm">Akses semua modul selamanya</p>
		</div>
		<Button variant="outline" {href}>Pilih Paket Pelajar</Button>
	</div>
{/if}

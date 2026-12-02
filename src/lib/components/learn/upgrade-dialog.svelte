<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import LockOpenIcon from '@lucide/svelte/icons/lock-open';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { api } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { rupiah } from '$lib/format.js';
	import type { CatalogDetail, Course, Quote } from '$lib/types.js';

	/**
	 * Shown when a member clicks a module/lesson their plan doesn't include: which plan unlocks it,
	 * every module that plan adds, and the upgrade price. Plan names come from the public catalog; the
	 * upgrade price comes from the checkout quote, since the backend caps the credit at what the member
	 * really paid (a class from a bundle counts its share of the bundle price).
	 */
	let {
		course,
		open = $bindable(false),
		needTier,
		lessonTitle
	}: { course: Course; open?: boolean; needTier: number; lessonTitle?: string } = $props();

	let detail = $state<CatalogDetail | null>(null);
	let failed = $state(false);
	$effect(() => {
		if (!open || detail) return;
		api<CatalogDetail>(`/catalog/${course.slug}`, { auth: false }).then(
			(d) => (detail = d),
			() => (failed = true)
		);
	});

	const owned = $derived(auth.user?.enrollments.find((e) => e.product.slug === course.slug));
	const plans = $derived([...(detail?.plans ?? [])].sort((a, b) => a.tier - b.tier));
	const ownedPrice = $derived(plans.find((p) => p.code === owned?.planCode)?.price ?? 0);
	// The cheapest plan that reaches the needed tier
	const target = $derived(plans.find((p) => p.tier >= needTier));
	const myTier = $derived(course.tier ?? 0);
	// Modules this upgrade opens (locked now, included in the target plan)
	const unlocks = $derived(
		target ? course.modules.filter((m) => m.minTier > myTier && m.minTier <= target.tier) : []
	);
	const lessonCount = $derived(unlocks.reduce((t, m) => t + m.lessons.length, 0));
	// Upgrade price from the quote; the list-price difference is only a placeholder until it arrives
	let quoted = $state<{ code: string; total: number } | null>(null);
	$effect(() => {
		const t = target;
		if (!open || !owned || !t || quoted?.code === t.code) return;
		api<Quote>('/checkout/quote', { body: { productSlug: course.slug, planCode: t.code } }).then(
			(q) => (quoted = { code: t.code, total: q.subtotal }),
			() => {}
		);
	});
	const price = $derived(
		!target ? 0 : !owned ? target.price : quoted?.code === target.code ? quoted.total : target.price - ownedPrice
	);
	/** No credit at all (e.g. access granted by an admin): it's the full price, not a difference */
	const noCredit = $derived(!!owned && !!target && price >= target.price);
	const checkoutHref = $derived(
		target ? `/checkout?course=${encodeURIComponent(course.slug)}&plan=${encodeURIComponent(target.code)}` : '/courses'
	);
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="gap-0 overflow-hidden p-0 sm:max-w-md [&_[data-slot=dialog-close]]:text-white [&_[data-slot=dialog-close]]:hover:bg-white/15 [&_[data-slot=dialog-close]]:hover:text-white">
		<!-- Bauhaus header -->
		<div class="head bg-primary relative isolate overflow-hidden px-6 pt-7 pb-6 text-white">
			<span class="s-circle" aria-hidden="true"></span>
			<span class="s-quarter" aria-hidden="true"></span>
			<span class="s-tri" aria-hidden="true"></span>
			<span class="lock grid size-12 place-items-center rounded-2xl bg-white text-[var(--bh-blue)]">
				<LockOpenIcon class="size-5" />
			</span>
			<Dialog.Title class="display mt-5 text-3xl leading-[1.05] text-white">
				{#if target}Buka dengan paket {target.name}{:else}Materi ini terkunci{/if}
			</Dialog.Title>
			<Dialog.Description class="mt-2 pr-10 text-sm text-white/75">
				{#if lessonTitle}"{lessonTitle}" belum termasuk di paketmu.{:else}Modul ini belum termasuk di paketmu.{/if}
			</Dialog.Description>
		</div>

		<div class="flex flex-col gap-5 p-6">
			{#if failed}
				<p class="text-muted-foreground text-sm">Info paket gagal dimuat. Lihat paket di halaman kelas.</p>
			{:else if !detail}
				<Skeleton class="h-24 w-full rounded-xl" />
				<Skeleton class="h-12 w-full rounded-full" />
			{:else if target}
				<div>
					<p class="text-muted-foreground text-xs font-medium tracking-wide uppercase">
						Yang kamu dapat · {unlocks.length} modul, {lessonCount} pelajaran
					</p>
					<ul class="mt-3 flex flex-col gap-2">
						{#each unlocks as m, i (m.id)}
							<li class="unlock flex items-center gap-3 text-sm" style="--i:{i}">
								<span class="tick grid size-5 shrink-0 place-items-center rounded-full"><CheckIcon class="size-3" strokeWidth={3} /></span>
								<span class="font-medium">{m.title}</span>
								<span class="text-muted-foreground text-xs">· {m.lessons.length} pelajaran</span>
							</li>
						{/each}
					</ul>
				</div>

				<div class="border-border flex items-end justify-between gap-3 border-t pt-5">
					<div>
						<p class="text-muted-foreground text-xs">
							{owned && !noCredit ? 'Upgrade, bayar selisih' : `Paket ${target.name}`}
						</p>
						<p class="flex items-baseline gap-2">
							<span class="text-3xl font-semibold tracking-tight tabular-nums">
								{owned && !noCredit ? '+' : ''}{rupiah(price)}
							</span>
							{#if owned && price < target.price}<span class="text-muted-foreground text-sm line-through">{rupiah(target.price)}</span>{/if}
						</p>
					</div>
					<p class="text-muted-foreground text-right text-xs leading-snug">Akses selamanya<br />progres tetap tersimpan</p>
				</div>

				<div class="flex flex-col-reverse gap-2 sm:flex-row">
					<Button variant="outline" class="sm:flex-1" onclick={() => (open = false)}>Nanti saja</Button>
					<Button href={checkoutHref} class="group/up sm:flex-[1.4]">
						Upgrade ke {target.name}
						<ArrowRightIcon class="transition-transform group-hover/up:translate-x-1" />
					</Button>
				</div>
			{:else}
				<p class="text-muted-foreground text-sm">Paket yang membuka materi ini sedang tidak dijual.</p>
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>

<style>
	/* Logo shapes drifting in the header */
	.head > span[class^='s-'] {
		position: absolute;
		z-index: -1;
		animation: drift 9s ease-in-out infinite alternate;
	}
	.s-circle {
		top: -2.5rem;
		right: -1.5rem;
		width: 8rem;
		height: 8rem;
		border-radius: 50%;
		background: var(--bh-red);
	}
	.s-quarter {
		bottom: -1.25rem;
		right: -0.75rem;
		width: 3.5rem;
		height: 3.5rem;
		border-radius: 100% 0 0 0;
		background: var(--bh-yellow);
		animation-delay: -3s !important;
	}
	.s-tri {
		top: 1.25rem;
		right: 8rem;
		width: 1.75rem;
		height: 1.75rem;
		background: rgb(255 255 255 / 0.18);
		clip-path: polygon(0 100%, 100% 0, 100% 100%);
		animation-delay: -6s !important;
	}
	@keyframes drift {
		to {
			transform: translate(-0.75rem, 0.5rem) rotate(18deg);
		}
	}
	/* The padlock opens with a little bounce */
	.lock {
		animation: pop 600ms cubic-bezier(0.34, 1.56, 0.64, 1) 120ms both;
	}
	@keyframes pop {
		from {
			transform: scale(0.4) rotate(-25deg);
			opacity: 0;
		}
	}
	.tick {
		background: color-mix(in oklab, var(--hot) 16%, transparent);
		color: var(--hot);
	}
	.unlock {
		animation: rise 500ms cubic-bezier(0.22, 1, 0.36, 1) calc(200ms + var(--i) * 70ms) both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.head > span,
		.lock,
		.unlock {
			animation: none;
		}
	}
</style>

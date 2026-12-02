<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import LockIcon from '@lucide/svelte/icons/lock';
	import BundleCard from '$lib/components/catalog/bundle-card.svelte';
	import { isCourseItem, itemPrice } from '$lib/bundles.js';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import { api } from '$lib/api.js';
	import { rupiah } from '$lib/format.js';
	import { classPlan } from '$lib/learn.js';
	import { reveal } from '$lib/motion.js';
	import type { CatalogBundle, CatalogItem } from '$lib/types.js';

	/**
	 * Classes the member hasn't bought, shown locked: nothing inside opens until it's bought (on its
	 * own or in a bundle). Plus the promo bundles that still add something for this member.
	 */
	let { ownedSlugs }: { ownedSlugs: string[] } = $props();

	let catalog = $state<CatalogItem[]>([]);
	let bundles = $state<CatalogBundle[]>([]);
	api<CatalogItem[]>('/catalog', { auth: false }).then((r) => (catalog = r), () => {});
	api<CatalogBundle[]>('/catalog/bundles', { auth: false }).then((r) => (bundles = r), () => {});

	const locked = $derived(catalog.filter((c) => !ownedSlugs.includes(c.slug)));
	// Only bundles that beat buying the missing classes one by one
	const usefulBundles = $derived(
		bundles.filter(
			(b) => b.items.reduce((t, i) => t + (isCourseItem(i) && ownedSlugs.includes(i.product.slug) ? 0 : itemPrice(i)), 0) > b.price
		)
	);
</script>

{#if locked.length}
	<section class="mt-14" aria-labelledby="terkunci">
		<div class="flex flex-wrap items-end justify-between gap-3">
			<div>
				<h2 id="terkunci" class="text-xl font-semibold tracking-[-0.03em]">Belum terbuka</h2>
				<p class="text-muted-foreground text-sm">Terbuka setelah kamu membeli kelasnya{usefulBundles.length ? ', atau ambil bundel biar lebih hemat' : ''}.</p>
			</div>
		</div>
		<div class="mt-5 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
			{#each locked as c, i (c.slug)}
				{@const plan = classPlan(c.plans)}
				<a
					use:reveal
					style="--d:{i * 80}ms"
					href="/courses/{c.slug}"
					class="group bg-card border-border hover:border-foreground/25 relative flex flex-col overflow-hidden rounded-2xl border transition-[border-color,translate] duration-500 hover:-translate-y-1"
				>
					<div class="relative">
						<CourseCover title={c.title} coverUrl={c.coverUrl} class="grayscale-[0.7] transition-[filter] duration-500 group-hover:grayscale-0" />
						<div class="bg-background/45 absolute inset-0 grid place-items-center backdrop-blur-[2px] transition-opacity duration-500 group-hover:opacity-60">
							<span class="lock bg-background/90 grid size-12 place-items-center rounded-full shadow-lg"><LockIcon class="size-5" /></span>
						</div>
					</div>
					<div class="flex flex-1 flex-col gap-2 p-5">
						<p class="text-muted-foreground font-mono text-xs">{c.moduleCount} modul · {c.lessonCount} video</p>
						<p class="leading-snug font-semibold">{c.title}</p>
						<div class="mt-auto flex items-center justify-between gap-3 pt-3">
							{#if plan}<p class="font-semibold">{rupiah(plan.price)}</p>{/if}
							<span class="text-hot flex items-center gap-1 text-sm font-medium">
								Buka kelas <ArrowRightIcon class="size-4 transition-transform group-hover:translate-x-1" />
							</span>
						</div>
					</div>
				</a>
			{/each}
		</div>
	</section>
{/if}

{#if usefulBundles.length}
	<section class="mt-14 flex flex-col gap-6" aria-label="Promo bundel">
		{#each usefulBundles as b, i (b.slug)}<BundleCard bundle={b} index={i} />{/each}
	</section>
{/if}

<style>
	/* The padlock gives a little shake on hover */
	.group:hover .lock {
		animation: shake 500ms ease-in-out;
	}
	@keyframes shake {
		20%,
		60% {
			transform: rotate(-12deg);
		}
		40%,
		80% {
			transform: rotate(12deg);
		}
	}
</style>

<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import PlayIcon from '@lucide/svelte/icons/play';
	import { Button } from '$lib/components/ui/button/index.js';
	import CourseCover from '$lib/components/learn/course-cover.svelte';
	import { duration, rupiah } from '$lib/format.js';
	import { inview } from '$lib/inview.js';
	import { classPlan } from '$lib/learn.js';
	import { countUp, reveal } from '$lib/motion.js';
	import type { CatalogDetail, CatalogItem } from '$lib/types.js';

	/**
	 * The main class on the landing page: its syllabus drawn as an editing timeline (a module is a track,
	 * a lesson is a clip; trailer clips are yellow and play), next to one price card. All of it comes from
	 * the catalog API, so it follows what the admin sets.
	 */
	let {
		item,
		detail,
		owned,
		buyHref,
		onplay
	}: {
		item: CatalogItem;
		/** null while loading or if it failed: the price card still shows */
		detail: CatalogDetail | null;
		owned: boolean;
		buyHref: string;
		onplay: (lessonId: string) => void;
	} = $props();

	const plan = $derived(classPlan(item.plans));
	const before = $derived(plan && item.compareAtPrice && item.compareAtPrice > plan.price ? item.compareAtPrice : null);
	const save = $derived(plan && before ? Math.round((1 - plan.price / before) * 100) : 0);
	const modules = $derived((detail?.curriculum ?? []).filter((m) => m.lessons.length));
	const firstPreview = $derived(modules.flatMap((m) => m.lessons).find((l) => l.previewLessonId)?.previewLessonId ?? null);
	const points = $derived(
		[
			`${item.moduleCount} modul, ${item.lessonCount} pelajaran`,
			item.totalDurationSec ? `${duration(item.totalDurationSec)} materi` : '',
			'Semua modul langsung terbuka',
			'Sekali bayar, akses selamanya'
		].filter(Boolean)
	);
	const TONES = ['blue', 'red', 'ink'];
	/** Clip length follows the lesson's duration, within limits so short ones stay readable */
	const grow = (sec: number | null) => Math.min(900, Math.max(240, sec ?? 300));
	const countRupiah = (n: number) => rupiah(Math.round(n));
</script>

<div class="grid gap-6 lg:grid-cols-[1.55fr_1fr] lg:items-start">
	<!-- Syllabus timeline -->
	<div use:reveal use:inview class="panel bg-card border-border relative min-w-0 overflow-hidden rounded-3xl border">
		<div class="border-border flex items-center justify-between gap-4 border-b px-5 py-4 md:px-7">
			<p class="min-w-0 truncate font-semibold">{item.title}</p>
			<p class="text-muted-foreground shrink-0 font-mono text-xs tabular-nums">{item.lessonCount} pelajaran</p>
		</div>

		{#if modules.length}
			<div class="relative flex flex-col gap-6 px-5 py-6 md:px-7">
				<span class="playhead" aria-hidden="true"><i></i></span>
				{#each modules as m, mi (mi)}
					<div class="flex flex-col gap-2.5">
						<h3 class="flex items-baseline gap-3 font-semibold">
							<span class="text-hot font-mono text-xs font-normal">{String(mi + 1).padStart(2, '0')}</span>{m.title}
						</h3>
						<ul class="flex flex-wrap gap-1.5">
							{#each m.lessons as l, li (li)}
								<li class="flex min-w-40 max-w-full" style="flex:{grow(l.durationSec)} 1 0">
									{#if l.previewLessonId}
										<button type="button" onclick={() => onplay(l.previewLessonId!)} class="clip trailer w-full cursor-pointer text-left" aria-label="Tonton trailer gratis: {l.title}">
											<span class="flex items-center gap-2 font-semibold"><PlayIcon class="size-3.5 shrink-0 fill-current" /><span class="truncate">{l.title}</span></span>
											<span class="meta">Trailer gratis</span>
										</button>
									{:else}
										<div class="clip {TONES[mi % TONES.length]} w-full">
											<span class="block truncate font-medium">{l.title}</span>
											<span class="meta">{l.type === 'VIDEO' ? 'Video' : 'Bacaan'}{#if l.durationSec && l.durationSec >= 60}&nbsp;· {duration(l.durationSec)}{/if}</span>
										</div>
									{/if}
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		{:else}
			<CourseCover title={item.title} coverUrl={item.coverUrl} />
			{#if item.description}<p class="text-muted-foreground px-5 py-6 leading-relaxed md:px-7">{item.description}</p>{/if}
		{/if}
	</div>

	<!-- Price -->
	<div use:reveal style="--d:120ms" class="price relative isolate overflow-hidden rounded-3xl p-7 text-white lg:sticky lg:top-24 lg:p-8">
		<span class="sh circle" aria-hidden="true"></span>
		<span class="sh quarter" aria-hidden="true"></span>
		{#if save && !owned}
			<span class="stamp display" aria-hidden="true">-{save}%</span>
		{/if}
		<p class="font-semibold">{owned ? 'Kelas kamu' : 'Akses penuh'}</p>
		{#if plan && !owned}
			<div class="mt-8">
				{#if before}<p class="text-white/75 tabular-nums line-through"><span class="sr-only">Harga sebelumnya </span>{rupiah(before)}</p>{/if}
				<p class="display mt-1 text-[clamp(2.75rem,5vw,3.75rem)] tabular-nums" use:countUp={{ value: plan.price, format: countRupiah }}></p>
			</div>
		{:else if owned}
			<p class="display mt-6 text-4xl">Sudah kamu miliki.</p>
		{/if}
		<ul class="mt-7 flex flex-col gap-3 border-t border-white/20 pt-6">
			{#each points as p, i (p)}
				<li class="flex items-center gap-3" style="--c:{i}"><span class="tick"><CheckIcon class="size-3.5" strokeWidth={3.5} /></span>{p}</li>
			{/each}
		</ul>
		<div class="mt-8 flex flex-col gap-3">
			{#if owned}
				<a href="/learn/{item.slug}" class="cta group/c">Buka kelas <ArrowRightIcon class="size-5 transition-transform group-hover/c:translate-x-1" /></a>
			{:else if plan}
				<a href={buyHref} class="cta group/c">Beli kelas ini <ArrowRightIcon class="size-5 transition-transform group-hover/c:translate-x-1" /></a>
			{/if}
			{#if firstPreview && !owned}
				<Button variant="ghost" size="lg" class="text-white hover:bg-white/15 hover:text-white" onclick={() => onplay(firstPreview)}><PlayIcon class="fill-current" /> Tonton trailer dulu</Button>
			{/if}
		</div>
	</div>
</div>

<style>
	.clip {
		min-width: 0;
		border-radius: 0.75rem;
		padding: 0.7rem 0.85rem;
		font-size: 0.875rem;
		transition:
			transform 350ms cubic-bezier(0.34, 1.56, 0.64, 1),
			box-shadow 350ms;
	}
	.clip:hover {
		transform: translateY(-3px);
	}
	.meta {
		display: block;
		margin-top: 0.15rem;
		font-size: 0.75rem;
		opacity: 0.85;
	}
	.blue {
		background: #1e3f8f;
		color: #fff;
	}
	.red {
		background: #b92218;
		color: #fff;
	}
	.ink {
		background: color-mix(in oklab, var(--foreground) 12%, var(--card));
	}
	.trailer {
		background: #f2b705;
		color: #141414;
	}
	.trailer:hover {
		box-shadow: 0 14px 34px -16px #f2b705;
	}
	.trailer:active {
		transform: scale(0.97);
	}
	.trailer:focus-visible {
		outline: 3px solid var(--foreground);
		outline-offset: 2px;
	}
	/* The playhead box is as wide as the panel, so a percentage translate crosses it all */
	.playhead {
		position: absolute;
		inset: 0;
		pointer-events: none;
		animation: play 14s linear infinite paused;
	}
	.playhead i {
		position: absolute;
		inset-block: 0;
		left: 0;
		width: 2px;
		background: var(--hot);
		opacity: 0.8;
	}
	.panel:global([data-inview]) .playhead {
		animation-play-state: running;
	}
	@keyframes play {
		to {
			transform: translateX(100%);
		}
	}

	.price {
		background: #1e3f8f;
		box-shadow: 0 40px 100px -50px #1e3f8f;
	}
	.sh {
		position: absolute;
		z-index: -1;
		transition: transform 900ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.circle {
		top: -4rem;
		right: -4rem;
		width: 13rem;
		height: 13rem;
		border-radius: 50%;
		background: #d72b1f;
	}
	.quarter {
		right: 0;
		bottom: 0;
		width: 9rem;
		height: 9rem;
		border-radius: 100% 0 0 0;
		background: rgb(255 255 255 / 0.08);
	}
	.price:hover .circle {
		transform: scale(1.15) translate(-0.5rem, 0.5rem);
	}
	.price:hover .quarter {
		transform: scale(1.3);
	}
	.stamp {
		position: absolute;
		top: 1.75rem;
		right: 1.5rem;
		padding: 0.6rem 0.8rem;
		border-radius: 0.8rem;
		background: #f2b705;
		color: #141414;
		font-size: 1.75rem;
		rotate: 6deg;
		animation: stamp 4s ease-in-out infinite;
	}
	@keyframes stamp {
		50% {
			rotate: -4deg;
			scale: 1.06;
		}
	}
	.tick {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 0.4rem;
		background: #f2b705;
		color: #141414;
		transform: scale(0);
		transition: transform 450ms cubic-bezier(0.34, 1.56, 0.64, 1) calc(var(--d, 0ms) + 250ms + var(--c) * 100ms);
	}
	.price:global([data-shown]) .tick {
		transform: scale(1);
	}
	.cta {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.6rem;
		height: 3.5rem;
		border-radius: 999px;
		background: #f2b705;
		color: #141414;
		font-size: 1.05rem;
		font-weight: 600;
		transition:
			transform 250ms cubic-bezier(0.34, 1.56, 0.64, 1),
			background-color 200ms;
	}
	.cta:hover {
		background: #ffca2b;
	}
	.cta:active {
		transform: scale(0.96);
	}
	.cta:focus-visible {
		outline: 3px solid #fff;
		outline-offset: 3px;
	}
</style>

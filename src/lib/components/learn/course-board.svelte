<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import FileTextIcon from '@lucide/svelte/icons/file-text';
	import LockIcon from '@lucide/svelte/icons/lock';
	import PlayIcon from '@lucide/svelte/icons/play';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import BhTile from '$lib/components/bauhaus/tile.svelte';
	import LessonThumb from '$lib/components/learn/lesson-thumb.svelte';
	import UpgradeDialog from '$lib/components/learn/upgrade-dialog.svelte';
	import LockOpenIcon from '@lucide/svelte/icons/lock-open';
	import { hash, randomTile, rng } from '$lib/bauhaus.js';
	import { clock } from '$lib/format.js';
	import { lessonHref, lockedByTier, nextLesson, tierName } from '$lib/learn.js';
	import { reveal } from '$lib/motion.js';
	import type { Course, CourseLesson } from '$lib/types.js';

	/**
	 * The class laid out as a board: each module gets a big gradient number, its progress (ring +
	 * count + length) and a grid of lesson cards. The next lesson is flagged "Lanjut di sini".
	 * Lessons without a thumbnail get a generated cover (number, title, a Bauhaus tile).
	 */
	let { course }: { course: Course } = $props();

	const next = $derived(nextLesson(course));
	const RING = 2 * Math.PI * 15;

	/** The tier a lesson really needs: its own or its module's, whichever is higher. */
	const needTier = (l: CourseLesson) =>
		Math.max(course.modules.find((m) => m.lessons.some((x) => x.id === l.id))?.minTier ?? 1, l.minTier);
	const lockReason = (l: CourseLesson) =>
		lockedByTier(course, l) ? `Tersedia di paket ${tierName(needTier(l))}` : 'Selesaikan pelajaran sebelumnya dulu';
	const hasThumb = (l: CourseLesson) => !!(l.thumbnail || l.thumbnailUrl);

	// Upgrade popup: opened from a tier-locked lesson or module
	let upOpen = $state(false);
	let upTier = $state(2);
	let upLesson = $state<string | undefined>();
	function askUpgrade(tier: number, lessonTitle?: string) {
		upTier = tier;
		upLesson = lessonTitle;
		upOpen = true;
	}
	const tierLocked = (minTier: number) => course.tier !== null && course.tier < minTier;
</script>

<div class="flex flex-col gap-16 md:gap-20">
	{#each course.modules as mod, mi (mod.id)}
		{@const done = mod.lessons.filter((l) => l.completed).length}
		{@const total = mod.lessons.length}
		{@const secs = mod.lessons.reduce((t, l) => t + (l.durationSec ?? 0), 0)}
		{@const pct = total ? done / total : 0}
		<section use:reveal aria-labelledby="mod-{mod.id}">
			<!-- Module header -->
			<div class="flex items-end gap-4 md:gap-6">
				<span class="num display shrink-0 text-7xl leading-[0.8] md:text-8xl" aria-hidden="true">{mi + 1}</span>
				<div class="flex min-w-0 flex-1 flex-col gap-1.5 pb-1">
					<p class="text-hot font-mono text-xs tracking-[0.18em] uppercase">
						Modul {mi + 1} · {total} pelajaran
						{#if course.tier !== null && course.tier < mod.minTier}· Paket {tierName(mod.minTier)}{/if}
					</p>
					<h2 id="mod-{mod.id}" class="text-2xl font-semibold tracking-[-0.03em] md:text-3xl">{mod.title}</h2>
					{#if mod.summary}<p class="text-muted-foreground">{mod.summary}</p>{/if}
					{#if tierLocked(mod.minTier)}
						<button
							type="button"
							onclick={() => askUpgrade(mod.minTier)}
							class="unlock-btn mt-2 flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium active:scale-95"
						>
							<LockOpenIcon class="size-3.5" /> Buka modul ini
						</button>
					{/if}
				</div>
				<div class="hidden shrink-0 items-center gap-3 pb-1 sm:flex">
					<div class="text-muted-foreground text-right font-mono text-xs leading-relaxed">
						<p><span class="text-foreground">{done}/{total}</span> selesai</p>
						{#if secs}<p>{clock(secs)}</p>{/if}
					</div>
					<svg viewBox="0 0 36 36" class="size-10 -rotate-90" aria-label="{Math.round(pct * 100)}% modul selesai" role="img">
						<circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" stroke-width="3" class="text-foreground/10" />
						<circle
							cx="18"
							cy="18"
							r="15"
							fill="none"
							stroke="currentColor"
							stroke-width="3"
							stroke-linecap="round"
							class="ring-fill {pct === 1 ? 'text-emerald-500' : 'text-primary'}"
							style="--full:{RING}; stroke-dasharray:{RING}; stroke-dashoffset:{RING * (1 - pct)}"
						/>
					</svg>
				</div>
			</div>

			<!-- Lessons -->
			<ul class="mt-8 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
				{#each mod.lessons as lesson, li (lesson.id)}
					{@const isNext = next?.id === lesson.id && !lesson.completed}
					{@const inProgress = !lesson.completed && lesson.lastPositionSec > 0}
					{@const tile = randomTile(rng(hash(lesson.id)))}
					<li class="lesson" style="--i:{li}">
						{#snippet card()}
							<div
								class="thumb border-border relative overflow-hidden rounded-xl border shadow-[0_18px_40px_-28px_rgb(0_0_0/0.6)]"
								class:is-next={isNext}
							>
								{#if hasThumb(lesson)}
									<LessonThumb
										url={lesson.thumbnailUrl}
										media={lesson.thumbnail}
										type={lesson.type}
										durationSec={lesson.durationSec}
										locked={lesson.locked}
										completed={lesson.completed}
										progress={inProgress && lesson.durationSec ? lesson.lastPositionSec / lesson.durationSec : 0}
										class="zoom w-full rounded-none sm:w-full"
									/>
								{:else}
									<!-- Generated cover -->
									<div class="zoom bg-card relative aspect-video overflow-hidden">
										<div class="from-foreground/[0.07] absolute inset-0 bg-gradient-to-br to-transparent"></div>
										<div class="absolute top-3 right-3 size-14 overflow-hidden rounded-lg opacity-90 sm:size-16">
											<BhTile {tile} />
										</div>
										<div class="absolute inset-x-4 bottom-4 flex flex-col gap-1.5 pr-16">
											<span class="bg-hot w-fit rounded-full px-2 py-0.5 font-mono text-[10px] font-medium text-white">
												{mi + 1}.{li + 1}
											</span>
											<p class="line-clamp-2 text-lg leading-tight font-semibold tracking-[-0.02em]">{lesson.title}</p>
										</div>
										{#if lesson.locked}
											<div class="bg-background/40 absolute inset-0 grid place-items-center backdrop-blur-[2px]">
												<span class="bg-background/80 rounded-full p-2"><LockIcon class="size-4" /></span>
											</div>
										{/if}
										{#if lesson.completed}
											<span class="absolute top-3 left-3 rounded-full bg-emerald-600 p-1 text-white"><CheckIcon class="size-3" /></span>
										{/if}
										{#if inProgress && lesson.durationSec}
											<span class="absolute inset-x-0 bottom-0 h-1 bg-black/30">
												<span class="bg-hot block h-full" style:width="{Math.min(100, (lesson.lastPositionSec / lesson.durationSec) * 100)}%"></span>
											</span>
										{/if}
										{#if lesson.durationSec}
											<span class="absolute right-2.5 bottom-2.5 rounded-md bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-white tabular-nums">
												{clock(lesson.durationSec)}
											</span>
										{/if}
									</div>
								{/if}

								{#if isNext}
									<span class="next-pill bg-hot absolute top-3 left-3 z-10 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium text-white">
										Lanjut di sini
									</span>
								{/if}
								{#if !lesson.locked}
									<!-- Play button on hover -->
									<span
										class="play bg-background/85 text-foreground absolute top-1/2 left-1/2 z-10 grid size-12 -translate-1/2 place-items-center rounded-full backdrop-blur"
										aria-hidden="true"
									>
										{#if lesson.type === 'VIDEO'}<PlayIcon class="ml-0.5 size-4" />{:else}<FileTextIcon class="size-4" />{/if}
									</span>
								{/if}
							</div>
							<div class="mt-3.5 flex flex-col gap-1 px-0.5">
								<p class="text-muted-foreground font-mono text-xs">
									{mi + 1}.{li + 1} · {mod.title}{#if lesson.type === 'TEXT'}&nbsp;· bacaan{/if}
								</p>
								<p class="leading-snug font-semibold tracking-[-0.01em] {lesson.locked ? 'text-muted-foreground' : ''}">{lesson.title}</p>
								{#if lesson.locked}
									<p class="text-muted-foreground flex items-center gap-1.5 text-xs">
										<LockIcon class="size-3" />{lockReason(lesson)}
										{#if lockedByTier(course, lesson)}<Badge variant="outline" class="ml-1">{tierName(needTier(lesson))}</Badge>{/if}
									</p>
								{/if}
							</div>
						{/snippet}

						{#if lesson.locked && lockedByTier(course, lesson)}
							<!-- Locked by plan: opens the upgrade popup -->
							<button
								type="button"
								class="locked group block w-full cursor-pointer rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
								aria-haspopup="dialog"
								onclick={() => askUpgrade(Math.max(mod.minTier, lesson.minTier), lesson.title)}
							>
								{@render card()}
							</button>
						{:else if lesson.locked}
							<div class="locked cursor-not-allowed" aria-disabled="true">{@render card()}</div>
						{:else}
							<a href={lessonHref(course.slug, lesson.id)} class="group block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
								{@render card()}
							</a>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<UpgradeDialog {course} bind:open={upOpen} needTier={upTier} lessonTitle={upLesson} />

<style>
	.unlock-btn {
		background: var(--hot);
		color: #fff;
		transition:
			transform 150ms,
			filter 200ms;
	}
	.unlock-btn:hover {
		filter: brightness(1.08);
	}
	/* Big module number in the brand colors, slowly shifting */
	.num {
		background: linear-gradient(120deg, var(--bh-blue), var(--bh-red), var(--bh-yellow), var(--bh-blue));
		background-size: 300% 100%;
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		animation: shift 8s ease-in-out infinite alternate;
	}
	:global(.dark) .num {
		background-image: linear-gradient(120deg, #7392e3, #ef6a55, #f2b705, #7392e3);
	}
	@keyframes shift {
		to {
			background-position: 100% 0;
		}
	}
	/* Progress ring fills when the module scrolls in */
	.ring-fill {
		transition: stroke-dashoffset 1.1s cubic-bezier(0.22, 1, 0.36, 1) 250ms;
	}
	:global([data-reveal]:not([data-shown])) .ring-fill {
		stroke-dashoffset: var(--full) !important;
	}
	/* Lesson cards rise in one after another */
	.lesson {
		opacity: 0;
		transform: translateY(16px);
		transition:
			opacity 600ms cubic-bezier(0.22, 1, 0.36, 1),
			transform 700ms cubic-bezier(0.22, 1, 0.36, 1);
		transition-delay: calc(200ms + var(--i) * 70ms);
	}
	:global([data-shown]) .lesson {
		opacity: 1;
		transform: none;
	}
	/* Hover: lift, zoom, play button */
	.thumb {
		transition:
			translate 350ms cubic-bezier(0.22, 1, 0.36, 1),
			box-shadow 350ms;
	}
	.thumb :global(.zoom) {
		transition: scale 700ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.play {
		opacity: 0;
		scale: 0.7;
		transition:
			opacity 250ms,
			scale 350ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	.group:hover .thumb,
	.group:focus-visible .thumb {
		translate: 0 -4px;
		box-shadow: 0 28px 50px -30px rgb(0 0 0 / 0.75);
	}
	.group:hover .thumb :global(.zoom) {
		scale: 1.05;
	}
	.group:hover .play,
	.group:focus-visible .play {
		opacity: 1;
		scale: 1;
	}
	.locked {
		opacity: 0.6;
		transition: opacity 250ms;
	}
	button.locked:hover,
	button.locked:focus-visible {
		opacity: 0.9;
	}
	/* "Continue here": a ring pulses around the next lesson */
	.is-next {
		box-shadow: 0 0 0 2px var(--hot);
	}
	.next-pill {
		animation: nudge 2.4s ease-in-out infinite;
	}
	@keyframes nudge {
		0%,
		70%,
		100% {
			transform: none;
		}
		80% {
			transform: translateY(-2px) rotate(-2deg);
		}
		90% {
			transform: translateY(0) rotate(1deg);
		}
	}
</style>

<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import CirclePlayIcon from '@lucide/svelte/icons/circle-play';
	import FileTextIcon from '@lucide/svelte/icons/file-text';
	import LockIcon from '@lucide/svelte/icons/lock';
	import { clock } from '$lib/format.js';
	import { cn } from '$lib/utils.js';
	import type { LessonThumbnail } from '$lib/types.js';

	/** 16:9 lesson thumbnail with its length; a neutral tile when there's no image. */
	let {
		url,
		media = null,
		type,
		durationSec,
		locked = false,
		completed = false,
		progress = 0,
		class: className
	}: {
		url?: string | null;
		/** Newer API: image or teaser clip; takes precedence over `url` */
		media?: LessonThumbnail | null;
		type: 'VIDEO' | 'TEXT';
		durationSec: number | null;
		locked?: boolean;
		completed?: boolean;
		/** 0–1, how far the member got (a bar along the bottom) */
		progress?: number;
		class?: string;
	} = $props();

	const image = $derived(media?.kind === 'IMAGE' ? media.url : media ? null : url);
	const clip = $derived(media?.kind === 'VIDEO' ? media.url : null);
	let failed = $state(false);

	/** Teaser clips play only while on screen (muted, looping), so a long list doesn't play them all. */
	function playInView(video: HTMLVideoElement) {
		const io = new IntersectionObserver(([e]) => (e.isIntersecting ? video.play().catch(() => {}) : video.pause()), {
			threshold: 0.5
		});
		io.observe(video);
		return { destroy: () => io.disconnect() };
	}
</script>

<div class={cn('bg-muted relative aspect-video w-28 shrink-0 overflow-hidden rounded-md sm:w-36', className)}>
	{#if clip && !failed}
		<video
			src={clip}
			muted
			loop
			playsinline
			preload="metadata"
			class="size-full object-cover"
			use:playInView
			onerror={() => (failed = true)}
		></video>
	{:else if image && !failed}
		<img src={image} alt="" class="size-full object-cover" loading="lazy" onerror={() => (failed = true)} />
	{:else}
		<div class="text-muted-foreground grid size-full place-items-center" aria-hidden="true">
			{#if locked}<LockIcon class="size-5" />{:else if type === 'VIDEO'}<CirclePlayIcon class="size-6" />{:else}<FileTextIcon
					class="size-6"
				/>{/if}
		</div>
	{/if}
	{#if locked && (image || clip) && !failed}
		<div class="absolute inset-0 grid place-items-center bg-black/30" aria-hidden="true">
			<span class="rounded-full bg-black/70 p-1.5 text-white"><LockIcon class="size-3.5" /></span>
		</div>
	{/if}
	{#if completed}
		<span class="absolute top-1 left-1 rounded-full bg-emerald-600 p-0.5 text-white" aria-hidden="true">
			<CheckIcon class="size-3" />
		</span>
	{/if}
	{#if progress > 0 && !completed}
		<span class="absolute inset-x-0 bottom-0 h-1 bg-black/40" aria-hidden="true">
			<span class="block h-full bg-red-600" style:width="{Math.min(100, progress * 100)}%"></span>
		</span>
	{/if}
	{#if durationSec}
		<span class="absolute right-1 bottom-1 rounded bg-black/75 px-1 text-[10px] font-medium text-white tabular-nums">
			{clock(durationSec)}
		</span>
	{/if}
</div>

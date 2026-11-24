<script lang="ts">
	import PlayIcon from '@lucide/svelte/icons/play';
	import { AspectRatio } from '$lib/components/ui/aspect-ratio/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import VideoPlayer from '$lib/components/learn/video-player.svelte';
	import { youTubeId } from '$lib/youtube.js';
	import type { Media } from '$lib/types.js';

	/**
	 * A video that only loads when played: a poster with a play button first. For galleries, where a dozen
	 * embedded players at once would be slow (and YouTube's API won't start them all).
	 */
	let { video, title }: { video: Media; title: string } = $props();

	let playing = $state(false);
	const ytId = $derived(video.provider === 'YOUTUBE' && video.ref ? youTubeId(video.ref) : null);
</script>

{#if playing}
	<VideoPlayer {video} autoplay />
{:else}
	<AspectRatio ratio={16 / 9} class="bg-muted relative overflow-hidden">
		{#if ytId}
			<img src="https://i.ytimg.com/vi/{ytId}/hqdefault.jpg" alt="" class="size-full object-cover" loading="lazy" />
		{/if}
		<div class="absolute inset-0 grid place-items-center bg-black/10">
			<Button size="icon-lg" class="rounded-full shadow-md" onclick={() => (playing = true)} aria-label="Putar contoh {title}">
				<PlayIcon class="fill-current" />
			</Button>
		</div>
	</AspectRatio>
{/if}

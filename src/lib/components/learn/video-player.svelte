<script lang="ts">
	import VideoOffIcon from '@lucide/svelte/icons/video-off';
	import { untrack } from 'svelte';
	import { AspectRatio } from '$lib/components/ui/aspect-ratio/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { loadYouTubeApi, youTubeId, youTubeStart, type YTPlayer } from '$lib/youtube.js';
	import type { Media } from '$lib/types.js';

	/**
	 * Lesson video.
	 * - R2/S3: signed URL in a native <video> → resume + progress + auto-complete.
	 * - YouTube: IFrame Player API → resume + progress + auto-complete as well.
	 * - Bunny / Vimeo / Cloudflare Stream: their iframe player (no progress events; the lesson is
	 *   completed with the button instead).
	 *
	 * Assumed ref formats (kelas-api doesn't document them): Bunny "libraryId/videoId", Vimeo "videoId",
	 * Cloudflare "videoUid", YouTube a video ID or any YouTube link.
	 * Mount it inside {#key lesson.id} so the final progress save of the previous lesson runs.
	 */
	let {
		video,
		startAt = 0,
		autoplay = false,
		onprogress,
		onended
	}: {
		video: Media;
		startAt?: number;
		/** Start playing right away (after a click on a poster, so browsers allow it) */
		autoplay?: boolean;
		onprogress?: (seconds: number) => void;
		onended?: () => void;
	} = $props();

	const ref = $derived(video.ref?.trim() ?? '');
	const src = $derived(video.url ?? null);
	// Also accept a YouTube link stored under another provider, in case it was registered that way
	const ytId = $derived(src ? null : video.provider === 'YOUTUBE' || /youtu/i.test(ref) ? youTubeId(ref) : null);

	function embedUrl(): string | null {
		if (!ref) return null;
		switch (video.provider) {
			case 'BUNNY': {
				// "libraryId/videoId"; library IDs are numeric, so placeholder refs (e.g. the demo seed's
				// "demo/intro") show the "not available" state instead of Bunny's raw JSON error page
				const [library, id] = ref.split('/');
				return /^\d+$/.test(library ?? '') && id ? `https://iframe.mediadelivery.net/embed/${library}/${id}?responsive=true` : null;
			}
			case 'VIMEO':
				return `https://player.vimeo.com/video/${encodeURIComponent(ref)}`;
			case 'CLOUDFLARE':
				return `https://iframe.videodelivery.net/${encodeURIComponent(ref)}`;
			default:
				return null;
		}
	}
	const embed = $derived(src || ytId ? null : embedUrl());

	// ── progress reporting (shared by <video> and YouTube) ──
	let lastReported = 0;
	/** Kept outside the players: on unmount they may already be gone when the final save runs. */
	let currentTime = 0;
	let played = false;

	function report(force = false) {
		if (!played || !onprogress) return;
		const t = Math.floor(currentTime);
		// Every 15 s while playing, or immediately on pause / end / leaving the page
		if (force || Math.abs(t - lastReported) >= 15) {
			lastReported = t;
			onprogress(t);
		}
	}

	$effect(() => {
		const save = () => document.visibilityState === 'hidden' && report(true);
		document.addEventListener('visibilitychange', save);
		return () => {
			document.removeEventListener('visibilitychange', save);
			report(true); // leaving the lesson
		};
	});

	// ── native <video> ──
	let videoEl = $state<HTMLVideoElement | null>(null);

	function onloaded() {
		// Resume, unless the saved position is at the very end
		if (videoEl && startAt > 0 && (!videoEl.duration || startAt < videoEl.duration - 5)) videoEl.currentTime = startAt;
		lastReported = currentTime = startAt;
	}

	// ── YouTube ──
	let ytEl = $state<HTMLDivElement | null>(null);
	let ytFailed = $state(false);

	$effect(() => {
		if (!ytId || !ytEl) return;
		const id = ytId;
		const el = ytEl;
		let player: YTPlayer | null = null;
		let timer: ReturnType<typeof setInterval> | undefined;
		let cancelled = false;
		const sync = () => {
			try {
				currentTime = player?.getCurrentTime() ?? currentTime;
			} catch {
				/* player not ready */
			}
		};

		loadYouTubeApi()
			.then((YT) => {
				if (cancelled) return;
				// Read once: later updates to the saved position must not recreate the player mid-playback
				const start = untrack(() => (startAt > 0 ? startAt : youTubeStart(ref)));
				lastReported = currentTime = start;
				player = new YT.Player(el, {
					videoId: id,
					host: 'https://www.youtube-nocookie.com',
					playerVars: { start: Math.floor(start), rel: 0, playsinline: 1, modestbranding: 1, autoplay: autoplay ? 1 : 0 },
					events: {
						onStateChange: ({ data }) => {
							clearInterval(timer);
							if (data === YT.PlayerState.PLAYING) {
								played = true;
								timer = setInterval(() => {
									sync();
									report();
								}, 5000);
							} else if (data === YT.PlayerState.PAUSED) {
								sync();
								report(true);
							} else if (data === YT.PlayerState.ENDED) {
								sync();
								report(true);
								onended?.();
							}
						}
					}
				});
			})
			.catch(() => (ytFailed = true));

		return () => {
			cancelled = true;
			clearInterval(timer);
			sync();
			player?.destroy();
		};
	});
</script>

<div class="bg-muted overflow-hidden rounded-xl border">
	<AspectRatio ratio={16 / 9}>
		{#if src}
			<!-- svelte-ignore a11y_media_has_caption -->
			<video
				bind:this={videoEl}
				{src}
				controls
				playsinline
				{autoplay}
				preload="metadata"
				class="size-full bg-black"
				onloadedmetadata={onloaded}
				onplay={() => (played = true)}
				ontimeupdate={() => {
					currentTime = videoEl?.currentTime ?? currentTime;
					report();
				}}
				onpause={() => report(true)}
				onended={() => {
					report(true);
					onended?.();
				}}
			></video>
		{:else if ytId && !ytFailed}
			<!-- The YouTube API replaces this element with its iframe -->
			<div class="size-full [&>iframe]:size-full"><div bind:this={ytEl}></div></div>
		{:else if ytId}
			<iframe
				src="https://www.youtube-nocookie.com/embed/{ytId}?rel=0&start={Math.floor(startAt)}{autoplay ? '&autoplay=1' : ''}"
				title="Video pelajaran"
				class="size-full"
				allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
			></iframe>
		{:else if embed}
			<iframe
				src={embed}
				title="Video pelajaran"
				class="size-full"
				loading="lazy"
				allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
			></iframe>
		{:else}
			<Empty.Root class="size-full">
				<Empty.Header>
					<Empty.Media variant="icon"><VideoOffIcon /></Empty.Media>
					<Empty.Title>Video belum tersedia</Empty.Title>
					<Empty.Description>Hubungi admin bila masalah ini berlanjut.</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{/if}
	</AspectRatio>
</div>

<script lang="ts">
	import { onMount } from 'svelte';
	import PauseIcon from '@lucide/svelte/icons/pause';
	import PlayIcon from '@lucide/svelte/icons/play';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import Volume2Icon from '@lucide/svelte/icons/volume-2';
	import VolumeXIcon from '@lucide/svelte/icons/volume-x';

	let video: HTMLVideoElement;
	let playing = $state(false);
	let muted = $state(true);
	let progress = $state(0);
	let wantsPlayback = true;

	function play() {
		void video.play().catch(() => {});
	}

	function togglePlayback() {
		wantsPlayback = video.paused;
		if (wantsPlayback) play();
		else video.pause();
	}

	function toggleSound() {
		video.muted = !video.muted;
		muted = video.muted;
	}

	function replay() {
		video.currentTime = 0;
		wantsPlayback = true;
		play();
	}

	onMount(() => {
		wantsPlayback = !matchMedia('(prefers-reduced-motion: reduce)').matches;
		let visible = false;
		const sync = () => {
			if (visible && wantsPlayback && !document.hidden) play();
			else video.pause();
		};
		const observer = new IntersectionObserver(([entry]) => {
			visible = entry.intersectionRatio >= 0.25;
			sync();
		}, { threshold: 0.25 });
		observer.observe(video);
		document.addEventListener('visibilitychange', sync);
		return () => {
			observer.disconnect();
			document.removeEventListener('visibilitychange', sync);
		};
	});
</script>

<figure class="phone mx-auto">
	<video
		bind:this={video}
		src="/reel/lp-hasil-edit.mp4"
		poster="/reel/lp-hasil-edit.jpg"
		preload="none"
		playsinline
		loop
		muted
		onplay={() => (playing = true)}
		onpause={() => (playing = false)}
		ontimeupdate={() => (progress = video.duration ? video.currentTime / video.duration : 0)}
		aria-label="Contoh hasil edit video dengan AI"
	></video>
	<span class="island" aria-hidden="true"></span>
	<div class="controls" role="group" aria-label="Kontrol video">
		<button type="button" onclick={togglePlayback} aria-label={playing ? 'Jeda video' : 'Putar video'}>
			{#if playing}<PauseIcon size={19} />{:else}<PlayIcon size={19} />{/if}
		</button>
		<button type="button" onclick={toggleSound} aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}>
			{#if muted}<VolumeXIcon size={19} />{:else}<Volume2Icon size={19} />{/if}
		</button>
		<button type="button" onclick={replay} aria-label="Putar ulang dari awal">
			<RotateCcwIcon size={18} />
		</button>
	</div>
	<figcaption class="reel-footer">
		<span>Contoh hasil edit</span>
		<div class="progress" aria-hidden="true"><span style:transform={`scaleX(${progress})`}></span></div>
		<span class="home-indicator" aria-hidden="true"></span>
	</figcaption>
</figure>

<style>
	.phone {
		position: relative;
		width: min(61vw, 14rem);
		aspect-ratio: 9 / 16;
		overflow: hidden;
		border: 5px solid #f2e9dc;
		border-radius: 2rem;
		background: #141414;
		box-shadow: -9px -9px 0 #35d4cf, 9px 9px 0 #f3628a, 0 29px 48px -20px #0a164b;
	}
	@media (min-width: 768px) {
		.phone { width: min(100%, 30svh, 19rem); }
	}
	video {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	.island {
		position: absolute;
		top: 0;
		left: 50%;
		width: 27%;
		height: 0.95rem;
		translate: -50% 0;
		border-radius: 0 0 0.85rem 0.85rem;
		background: #f2e9dc;
		pointer-events: none;
	}
	.island::after {
		content: '';
		position: absolute;
		inset: 0.32rem 28% auto;
		height: 0.22rem;
		border-radius: 999px;
		background: #141414;
	}
	.controls {
		position: absolute;
		right: 0.5rem;
		bottom: 3.85rem;
		display: grid;
		gap: 0.25rem;
	}
	button {
		display: grid;
		width: 2.75rem;
		height: 2.75rem;
		place-items: center;
		border: 1px solid #ffffff60;
		border-radius: 999px;
		background: #141414b3;
		color: white;
		cursor: pointer;
	}
	button:focus-visible { outline: 2px solid #f2b705; outline-offset: 2px; }
	.reel-footer {
		position: absolute;
		inset: auto 0 0;
		display: grid;
		gap: 0.45rem;
		padding: 0.9rem 0.8rem 0.4rem;
		background: linear-gradient(transparent, #141414 65%);
		color: #fff;
		font-size: 0.75rem;
		font-weight: 650;
	}
	.progress {
		height: 3px;
		border-radius: 999px;
		background: #ffffff55;
		overflow: hidden;
	}
	.progress span {
		display: block;
		height: 100%;
		background: linear-gradient(90deg, #35d4cf, #f3628a);
		transform-origin: left;
	}
	.home-indicator {
		justify-self: center;
		width: 33%;
		height: 3px;
		border-radius: 999px;
		background: #fff;
	}
</style>

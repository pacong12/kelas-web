<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import { inview } from '$lib/inview.js';

	/**
	 * "Try it": tap a prompt and the phone changes, like asking for an edit. Everything is CSS
	 * (transform/opacity) on a few divs, so it stays light on cheap phones and in in-app browsers.
	 */
	let { onbuy }: { onbuy: string } = $props();

	const PROMPTS = [
		{ id: 'cut', text: 'Buang jedanya' },
		{ id: 'cap', text: 'Kasih caption' },
		{ id: 'broll', text: 'Tambah B-roll' },
		{ id: 'color', text: 'Hidupkan warnanya' }
	] as const;
	type Id = (typeof PROMPTS)[number]['id'];
	let on = $state<Record<Id, boolean>>({ cut: false, cap: false, broll: false, color: false });
	const count = $derived(Object.values(on).filter(Boolean).length);
	const done = $derived(count === PROMPTS.length);
	let phone: HTMLDivElement;
	function tap(id: Id) {
		on[id] = !on[id];
		const turn = on[id] ? 5 : -5;
		phone.animate(
			[{ transform: 'none' }, { transform: `scale(1.07) rotate(${turn}deg)` }, { transform: `scale(0.98) rotate(${-turn / 2}deg)` }, { transform: 'none' }],
			{ duration: 520, easing: 'cubic-bezier(0.34,1.4,0.64,1)' }
		);
	}
	const reset = () => (on = { cut: false, cap: false, broll: false, color: false });

	const WORDS = ['ngedit', 'itu', 'gampang'];
	// Confetti in the logo shapes: [x, y, turn, color, shape]
	const BITS = Array.from({ length: 18 }, (_, i) => ({
		x: Math.cos((i / 18) * Math.PI * 2) * (90 + (i % 3) * 38),
		y: Math.sin((i / 18) * Math.PI * 2) * (120 + (i % 4) * 34),
		r: (i * 67) % 360,
		c: ['#1e3f8f', '#d72b1f', '#f2b705'][i % 3],
		s: ['sq', 'qt', 'tr'][i % 3]
	}));
</script>

<div use:inview class="try grid items-center gap-8 md:grid-cols-2 md:gap-16">
	<div class="float relative mx-auto">
		<div bind:this={phone} class="phone" class:cut={on.cut} class:cap={on.cap} class:broll={on.broll} class:color={on.color}>
			<div class="scene" aria-hidden="true">
				<span class="sun"></span><span class="hill"></span>
				<div class="person"><span class="body"></span><span class="head"><i class="eye l"></i><i class="eye r"></i><i class="mouth"></i></span></div>
			</div>
			<span class="eee" aria-hidden="true">eee…</span>
			<div class="insert" aria-hidden="true"><i></i><i></i><i></i></div>
			<p class="words" aria-hidden="true">{#each WORDS as w, i (w)}<span style="--i:{i}">{w}</span>{/each}</p>
			<div class="strip" aria-hidden="true"><b></b><u></u><b></b><u></u><b></b></div>
		</div>
		{#if done}
			<span class="confetti" aria-hidden="true">
				{#each BITS as c, i (i)}<i class={c.s} style="--x:{c.x}px; --y:{c.y}px; --r:{c.r}deg; background:{c.c}"></i>{/each}
			</span>
		{/if}
	</div>

	<div class="flex flex-col gap-4">
		<div class="grid grid-cols-2 gap-2.5 md:grid-cols-1" role="group" aria-label="Pilih perintah edit">
			{#each PROMPTS as p, i (p.id)}
				<button type="button" class="prompt" aria-pressed={on[p.id]} class:idle={count === 0} style="--i:{i}" onclick={() => tap(p.id)}>
					<span class="box">{#if on[p.id]}<CheckIcon class="size-4" strokeWidth={3.5} />{/if}</span>{p.text}
				</button>
			{/each}
		</div>
		<div class="min-h-32" aria-live="polite">
			{#if done}
				<p class="big">Barusan kamu ngedit.<br />4 ketukan doang.</p>
				<div class="mt-4 flex flex-wrap items-center gap-4">
					<a href={onbuy} class="go">Mau bisa beneran</a>
					<button type="button" class="min-h-11 px-1 underline underline-offset-4" onclick={reset}>Ulangi</button>
				</div>
			{:else}
				<p class="big">{count === 0 ? 'Tap salah satu.' : `${PROMPTS.length - count} lagi.`}</p>
				<p class="mt-2 opacity-70">Simulasi. Di kelas, kamu ngetik perintahnya ke Claude.</p>
			{/if}
		</div>
	</div>
</div>

<style>
	.phone {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		height: min(46svh, 30rem);
		aspect-ratio: 9 / 16;
		border-radius: 2rem;
		border: 6px solid #141414;
		background: #cfcac2;
		box-shadow: 0 40px 70px -40px rgb(0 0 0 / 0.55);
	}
	.scene {
		position: absolute;
		inset: 0;
		background: #7fa0ee;
		filter: grayscale(1) contrast(0.75) brightness(1.05);
		transition:
			filter 700ms,
			transform 900ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.color .scene {
		filter: none;
		transform: scale(1.08);
	}
	.sun {
		position: absolute;
		top: 9%;
		right: -12%;
		width: 58%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #f2b705;
	}
	.hill {
		position: absolute;
		left: -20%;
		bottom: 0;
		width: 90%;
		aspect-ratio: 1;
		border-radius: 0 100% 0 0;
		background: #1e3f8f;
	}
	.person {
		position: absolute;
		inset: auto 0 0;
		height: 62%;
		animation: sway 3s ease-in-out infinite alternate;
	}
	.body {
		position: absolute;
		left: 14%;
		right: 14%;
		bottom: -6%;
		height: 48%;
		border-radius: 50% 50% 0 0 / 80% 80% 0 0;
		background: #d72b1f;
	}
	.head {
		position: absolute;
		left: 31%;
		top: 6%;
		width: 38%;
		aspect-ratio: 0.86;
		border-radius: 45% 45% 48% 48%;
		background: #f6d3b3;
		box-shadow: inset 0 1.6rem 0 #141414;
	}
	.eye {
		position: absolute;
		top: 48%;
		width: 9%;
		height: 9%;
		border-radius: 50%;
		background: #141414;
	}
	.eye.l {
		left: 25%;
	}
	.eye.r {
		right: 25%;
	}
	.mouth {
		position: absolute;
		left: 36%;
		bottom: 17%;
		width: 28%;
		height: 12%;
		border-radius: 30% 30% 60% 60%;
		background: #7a1d16;
		animation: talk 420ms ease-in-out infinite alternate;
	}
	@keyframes sway {
		from {
			transform: translateX(-2%);
		}
		to {
			transform: translateX(2%);
		}
	}
	@keyframes talk {
		to {
			transform: scaleY(0.25);
		}
	}
	.eee {
		position: absolute;
		top: 24%;
		left: 8%;
		padding: 0.3rem 0.7rem;
		border-radius: 0.7rem 0.7rem 0.7rem 0.1rem;
		background: #fff;
		color: #141414;
		font-weight: 600;
		animation: eee 1.6s ease-in-out infinite;
		transition: scale 350ms cubic-bezier(0.5, 0, 0.75, 0);
	}
	.cut .eee {
		scale: 0;
	}
	@keyframes eee {
		50% {
			transform: rotate(-6deg) translateY(-4px);
		}
	}
	/* B-roll card */
	.insert {
		position: absolute;
		top: 7%;
		left: 8%;
		right: 8%;
		height: 24%;
		overflow: hidden;
		border-radius: 1rem;
		border: 3px solid #fff;
		background: #141414;
		transform: translateX(120%) rotate(8deg);
		transition: transform 600ms cubic-bezier(0.34, 1.4, 0.64, 1);
	}
	.broll .insert {
		transform: none;
	}
	.insert i {
		position: absolute;
		inset: 0;
		background: #1e3f8f;
		animation: wipe 3.6s cubic-bezier(0.65, 0, 0.35, 1) infinite;
	}
	.insert i:nth-child(2) {
		background: #d72b1f;
		animation-delay: -1.2s;
	}
	.insert i:nth-child(3) {
		background: #f2b705;
		animation-delay: -2.4s;
	}
	@keyframes wipe {
		0% {
			transform: translateX(100%);
		}
		15%,
		33% {
			transform: none;
		}
		48%,
		100% {
			transform: translateX(-100%);
		}
	}
	/* Captions */
	.words {
		position: absolute;
		inset: auto 0 14%;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.25rem;
		padding-inline: 0.75rem;
		font-size: 1.35rem;
		font-weight: 700;
		letter-spacing: -0.03em;
		color: #fff;
		opacity: 0;
		scale: 0.7;
		transition:
			opacity 200ms,
			scale 450ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	.cap .words {
		opacity: 1;
		scale: 1;
	}
	.words span {
		padding: 0.05rem 0.45rem;
		border-radius: 0.5rem;
		background: #141414;
		animation: word 1.8s steps(1) calc(var(--i) * 0.6s) infinite;
	}
	@keyframes word {
		0% {
			background: #f2b705;
			color: #141414;
		}
		33% {
			background: #141414;
			color: #fff;
		}
	}
	/* Timeline strip: the red gaps collapse */
	.strip {
		position: absolute;
		inset: auto 7% 5%;
		display: flex;
		gap: 3px;
		height: 1.5rem;
	}
	.strip b {
		flex: 3;
		border-radius: 4px;
		background: #fff;
	}
	.strip u {
		flex: 2;
		border-radius: 4px;
		background: repeating-linear-gradient(-45deg, #d72b1f 0 4px, #8f1b13 4px 8px);
		transition: flex-grow 600ms cubic-bezier(0.65, 0, 0.35, 1);
	}
	.cut .strip u {
		flex-grow: 0.0001;
	}
	.try:not(:global([data-inview])) :is(.float, .idle, .person, .mouth, .eee, .insert i, .words span) {
		animation-play-state: paused;
	}

	.prompt {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		min-height: 3.6rem;
		padding: 0.6rem 0.9rem;
		border-radius: 1.1rem;
		background: #fff;
		color: #141414;
		box-shadow: inset 0 0 0 2px #141414;
		font-size: clamp(0.95rem, 4vw, 1.2rem);
		font-weight: 600;
		line-height: 1.15;
		text-align: left;
		touch-action: manipulation;
		transition:
			transform 250ms cubic-bezier(0.34, 1.56, 0.64, 1),
			background-color 250ms,
			color 250ms;
	}
	.prompt.idle {
		animation: wiggle 3.2s ease-in-out calc(var(--i) * 260ms) infinite;
	}
	@keyframes wiggle {
		0%,
		78%,
		100% {
			rotate: 0deg;
		}
		82%,
		92% {
			rotate: -2.5deg;
		}
		87%,
		97% {
			rotate: 2.5deg;
		}
	}
	.float {
		animation: float 5s ease-in-out infinite alternate;
	}
	@keyframes float {
		from {
			transform: translateY(0.4rem) rotate(-1.6deg);
		}
		to {
			transform: translateY(-0.5rem) rotate(1.6deg);
		}
	}
	.prompt:active {
		transform: scale(0.94);
	}
	.prompt[aria-pressed='true'] {
		background: #141414;
		color: #fff;
	}
	.prompt:focus-visible,
	.go:focus-visible {
		outline: 3px solid #1e3f8f;
		outline-offset: 3px;
	}
	.box {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 0.4rem;
		box-shadow: inset 0 0 0 2px currentColor;
	}
	.prompt[aria-pressed='true'] .box {
		background: #f2b705;
		color: #141414;
		box-shadow: none;
	}
	.big {
		font-size: clamp(1.9rem, 8vw, 3.25rem);
		font-weight: 700;
		line-height: 1;
		letter-spacing: -0.045em;
	}
	.go {
		display: inline-grid;
		place-items: center;
		height: 3.4rem;
		padding-inline: 1.5rem;
		border-radius: 999px;
		background: #d72b1f;
		color: #fff;
		font-weight: 700;
	}
	.confetti {
		position: absolute;
		top: 50%;
		left: 50%;
		z-index: 2;
		pointer-events: none;
	}
	.confetti i {
		position: absolute;
		width: 1.1rem;
		height: 1.1rem;
		animation: burst 1.3s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	.confetti .qt {
		border-radius: 0 100% 0 0;
	}
	.confetti .tr {
		clip-path: polygon(0 100%, 100% 0, 100% 100%);
	}
	@keyframes burst {
		from {
			transform: scale(0);
			opacity: 1;
		}
		60% {
			opacity: 1;
		}
		to {
			transform: translate(var(--x), var(--y)) rotate(var(--r)) scale(1.1);
			opacity: 0;
		}
	}
</style>

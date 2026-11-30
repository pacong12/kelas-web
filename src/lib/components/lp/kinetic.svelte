<script lang="ts">
	import { enter } from '$lib/lp-motion.js';

	/**
	 * Big heading whose words spring up one after another when it comes on screen, and hop when touched.
	 * `wave`: the index of a line whose letters keep waving.
	 */
	let { lines, wave = -1, class: cls = '' }: { lines: string[]; wave?: number; class?: string } = $props();

	const hop = (e: PointerEvent) =>
		(e.currentTarget as HTMLElement).animate(
			[{ transform: 'none' }, { transform: 'translateY(-0.16em) rotate(-4deg)' }, { transform: 'none' }],
			{ duration: 420, easing: 'cubic-bezier(0.34,1.56,0.64,1)' }
		);
	const offset = (i: number) => lines.slice(0, i).reduce((n, l) => n + l.split(' ').length, 0);
</script>

<h2 use:enter class="kin {cls}" aria-label={lines.join(' ')}>
	{#each lines as line, li (li)}
		<span class="line" aria-hidden="true">
			{#each line.split(' ') as w, wi (wi)}
				<!-- svelte-ignore a11y_no_static_element_interactions (decorative: the words hop) -->
				<span class="w" style="--i:{offset(li) + wi}" onpointerenter={hop}>
					{#if li === wave}{#each [...w] as ch, ci (ci)}<span class="ch" style="--c:{ci}">{ch}</span>{/each}{:else}{w}{/if}
				</span>{' '}
			{/each}
		</span>
	{/each}
</h2>

<style>
	.kin {
		position: relative;
		z-index: 1;
	}
	.line {
		display: block;
	}
	.w {
		display: inline-block;
		white-space: nowrap;
	}
	.kin:global([data-wait]) .w {
		opacity: 0;
	}
	.kin:global([data-in]) .w {
		animation: spring 800ms cubic-bezier(0.2, 1.5, 0.4, 1) calc(var(--i) * 90ms) both;
	}
	@keyframes spring {
		from {
			opacity: 0;
			transform: translateY(0.7em) rotate(9deg) scale(0.8);
		}
	}
	.ch {
		display: inline-block;
		animation: wave 2s cubic-bezier(0.45, 0, 0.55, 1) calc(var(--c) * 90ms) infinite;
	}
	@keyframes wave {
		0%,
		60%,
		100% {
			transform: none;
		}
		30% {
			transform: translateY(-0.13em) rotate(-3deg);
		}
	}
</style>

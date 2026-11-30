<script lang="ts">
	/** A price whose digits spin like a slot machine when it comes on screen (and again on tap). */
	let { text, class: cls = '' }: { text: string; class?: string } = $props();

	const chars = $derived([...text].map((c, i) => ({ c, i, digit: /\d/.test(c) })));
	let spun = $state(true); // without JS the price is simply there

	function spin(node: HTMLElement) {
		if (node.getBoundingClientRect().top >= innerHeight) spun = false;
		const io = new IntersectionObserver(([e]) => e.isIntersecting && ((spun = true), io.disconnect()), { threshold: 0.6 });
		io.observe(node);
		return { destroy: () => io.disconnect() };
	}
	function again() {
		spun = false;
		setTimeout(() => (spun = true), 60);
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (a decoration: the price is readable without it) -->
<p use:spin class="slot {cls}" class:spun onclick={again}>
	<span class="sr-only">{text}</span>
	{#each chars as { c, i, digit } (i)}
		{#if digit}
			<span class="cell" aria-hidden="true"><span class="reel" style="--n:{10 + Number(c)}; --i:{i}">{#each Array.from({ length: 20 }, (_, n) => n % 10) as n, k (k)}<b>{n}</b>{/each}</span></span>
		{:else}<span aria-hidden="true">{c === ' ' || c === ' ' ? ' ' : c}</span>{/if}
	{/each}
</p>

<style>
	.slot {
		display: flex;
		cursor: pointer;
	}
	.cell {
		position: relative;
		display: inline-block;
		height: 1em;
		overflow: clip;
		overflow-clip-margin: 0;
		line-height: 1;
	}
	.reel {
		display: block;
		transform: translateY(0);
	}
	.reel b {
		display: block;
		height: 1em;
		font-weight: inherit;
	}
	.slot {
		line-height: 1;
	}
	.spun .reel {
		transform: translateY(calc(var(--n) * -1em));
		transition: transform calc(900ms + var(--i) * 130ms) cubic-bezier(0.2, 1.05, 0.3, 1);
	}
</style>

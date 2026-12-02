<script lang="ts">
	/** Time left until `end` (ms). `big` = four large tiles, otherwise one compact line. */
	let { end, big = false, onend }: { end: number; big?: boolean; onend?: () => void } = $props();

	let now = $state(Date.now());
	$effect(() => {
		const id = setInterval(() => {
			now = Date.now();
			if (now >= end) {
				clearInterval(id);
				onend?.();
			}
		}, 1000);
		return () => clearInterval(id);
	});

	const left = $derived(Math.max(0, Math.floor((end - now) / 1000)));
	const pad = (n: number) => String(n).padStart(2, '0');
	const parts = $derived([
		{ v: pad(Math.floor(left / 86400)), l: 'hari' },
		{ v: pad(Math.floor(left / 3600) % 24), l: 'jam' },
		{ v: pad(Math.floor(left / 60) % 60), l: 'menit' },
		{ v: pad(left % 60), l: 'detik' }
	]);
	const until = $derived(
		new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(end)
	);
</script>

<div class={big ? 'big' : 'line'}>
	<span class="sr-only">Promo berakhir {until} WIB</span>
	{#each parts as p, i (p.l)}
		<span class="part" aria-hidden="true">
			<span class="num">
				{#key p.v}<span class="roll">{p.v}</span>{/key}
			</span>
			<span class="unit">{big ? p.l : p.l[0]}</span>
		</span>
	{/each}
</div>

<style>
	.num {
		display: inline-block;
		font-variant-numeric: tabular-nums;
	}
	.roll {
		display: block;
	}
	.big .roll {
		animation: roll 260ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	@keyframes roll {
		from {
			transform: translateY(-12%);
		}
	}
	.line {
		display: inline-flex;
		gap: 0.5rem;
		font-weight: 700;
		white-space: nowrap;
	}
	.line .part {
		display: inline-flex;
		align-items: baseline;
		gap: 1px;
	}
	.line .unit {
		font-size: 0.7em;
		opacity: 0.75;
	}
	.big {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.5rem;
	}
	.big .part {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.15rem;
		padding: 0.8rem 0 0.7rem;
		border-radius: 1rem;
		background: #141414;
		color: #fff;
	}
	.big .part:last-child {
		background: #f2b705;
		color: #141414;
	}
	.big .num {
		font-size: clamp(2rem, 10vw, 3.75rem);
		font-weight: 700;
		line-height: 1;
		letter-spacing: -0.04em;
	}
	.big .unit {
		font-size: 0.8rem;
	}
</style>

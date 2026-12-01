<script lang="ts">
	import { onMount } from 'svelte';
	import HubReel from '$lib/components/home/hub-reel.svelte';

	/**
	 * Hero visual: particles flow into the phone screen and fan out to four results. The canvas
	 * animation is capped at 60 fps and pauses off screen or in a hidden tab.
	 */

	// Each result streams out in one of the logo colors (rgb for the canvas, css for the label)
	const OUTPUTS = [
		{ title: 'Jeda dibuang', sub: 'diam & "eee" hilang', rgb: '220,52,38', css: 'var(--hot)' },
		{ title: 'Caption per kata', sub: 'mengikuti suara', rgb: '242,183,5', css: '#e0a800' },
		{ title: 'Sound effect', sub: 'pas di momennya', rgb: '70,110,220', css: 'var(--dim)' },
		{ title: 'Render 60 fps', sub: 'siap upload', rgb: '', css: '' }
	];

	let wrap: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	// Where the labels sit (percent of the box), computed with the curves
	let labelPos = $state<{ x: number; y: number }[]>([]);
	let narrow = $state(false);
	const phoneCenterY = $derived(narrow ? 0.44 : 0.5);
	// The frame dimensions also determine where the streams meet the phone.
	let phoneWidth = $state(0);

	type Pt = { x: number; y: number };
	type Curve = { p0: Pt; p1: Pt; p2: Pt; p3: Pt; inflow: boolean; color: string };
	/** A curve ready to draw: a lookup table of points + unit normals, and its particles. */
	type Stream = {
		lut: Float32Array; // [x, y, nx, ny] × SAMPLES
		inflow: boolean;
		color: string; // '' = theme ink
		u: Float32Array; // position along the curve (0–1)
		v: Float32Array; // speed
		off: Float32Array; // offset across the curve
		big: Uint8Array; // 1 = 2px dot
	};

	const SAMPLES = 96;
	const bez = (c: Curve, t: number): Pt => {
		const m = 1 - t;
		const a = m * m * m,
			b = 3 * m * m * t,
			d = 3 * m * t * t,
			e = t * t * t;
		return {
			x: a * c.p0.x + b * c.p1.x + d * c.p2.x + e * c.p3.x,
			y: a * c.p0.y + b * c.p1.y + d * c.p2.y + e * c.p3.y
		};
	};
	const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

	/** Sample a curve once: positions and normals, so drawing needs no Bézier math per frame. */
	function sample(c: Curve) {
		const lut = new Float32Array(SAMPLES * 4);
		for (let i = 0; i < SAMPLES; i++) {
			const t = i / (SAMPLES - 1);
			const p = bez(c, t);
			const q = bez(c, Math.min(1, t + 0.01));
			const r = t >= 0.99 ? bez(c, t - 0.01) : p;
			const dx = t >= 0.99 ? p.x - r.x : q.x - p.x;
			const dy = t >= 0.99 ? p.y - r.y : q.y - p.y;
			const l = Math.hypot(dx, dy) || 1;
			lut.set([p.x, p.y, -dy / l, dx / l], i * 4);
		}
		return lut;
	}

	onMount(() => {
		const ctx = canvas.getContext('2d', { alpha: true })!;
		let W = 0,
			H = 0,
			cx = 0,
			cy = 0;
		let streams: Stream[] = [];
		let mobileConnectors: { path: Path2D; color: string }[] = [];
		let perCurve = 0;
		// How many particles per curve are drawn right now (lowered if frames get slow)
		let active = 0;
		let ink = 'rgb(240,230,214)';

		const readColor = () => {
			ink = getComputedStyle(canvas).color;
		};

		const layout = () => {
			const r = wrap.getBoundingClientRect();
			W = r.width;
			H = r.height;
			const dpr = Math.min(1.5, devicePixelRatio || 1);
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			narrow = W < 720;
			cx = W / 2;
			cy = H * phoneCenterY;
			phoneWidth = Math.min(H * (narrow ? 0.42 : 0.46), W * (narrow ? 0.58 : 0.24));
			const halfPhoneWidth = phoneWidth / 2;
			const halfPhoneHeight = phoneWidth * 8 / 9;

			const curves: Curve[] = [];
			if (narrow) {
				for (const offset of [-1, 0, 1]) {
					const startX = cx + offset * 5;
					const endX = cx + offset * halfPhoneWidth * 0.45;
					const top = cy - halfPhoneHeight;
					curves.push({
						p0: { x: startX, y: 0 },
						p1: { x: startX, y: top / 2 },
						p2: { x: endX, y: top / 2 },
						p3: { x: endX, y: top },
						inflow: true,
						color: ''
					});
				}
			} else {
				const inflowPositions = [0.08, 0.3, 0.52, 0.78, 0.96];
				inflowPositions.forEach((fy, i) => {
					const end = { x: cx - halfPhoneWidth, y: cy + (i - 2) * halfPhoneWidth * 0.42 };
					const start = { x: -10, y: H * fy };
					const bend = Math.min(halfPhoneWidth * 1.2, (end.x - start.x) * 0.5);
					curves.push({ p0: start, p1: { x: (end.x - start.x) * 0.5, y: start.y }, p2: { x: end.x - bend, y: end.y }, p3: end, inflow: true, color: '' });
				});
			}
			const endX = W * 0.8;
			const outs = [0.14, 0.38, 0.62, 0.86];
			labelPos = outs.map((fy) => ({ x: (endX / W) * 100, y: fy * 100 }));
			OUTPUTS.forEach(({ rgb }, i) => {
				const color = rgb ? `rgb(${rgb})` : '';
				if (narrow) {
					const start = { x: cx + (i - 1.5) * phoneWidth / OUTPUTS.length, y: cy + halfPhoneHeight };
					const end = { x: W * (i + 0.5) / OUTPUTS.length, y: H };
					const bendY = (start.y + end.y) / 2;
					curves.push({
						p0: start,
						p1: { x: start.x, y: bendY },
						p2: { x: end.x, y: bendY },
						p3: end,
						inflow: false,
						color
					});
					return;
				}
				const start = { x: cx + halfPhoneWidth, y: cy + (i - 1.5) * halfPhoneWidth * 0.5 };
				const end = { x: endX, y: H * outs[i] };
				curves.push({
					p0: start,
					p1: { x: start.x + Math.min(halfPhoneWidth * 1.1, (end.x - start.x) * 0.5), y: start.y },
					p2: { x: end.x - (end.x - start.x) * 0.45, y: end.y },
					p3: end,
					inflow: false,
					color
				});
			});
			mobileConnectors = narrow ? curves.map(({ p0, p1, p2, p3, color }) => {
				const path = new Path2D();
				path.moveTo(p0.x, p0.y);
				path.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
				return { path, color };
			}) : [];

			perCurve = Math.round((narrow ? 55 : 95) * Math.min(1.15, W / 1200 + 0.4));
			active = perCurve;
			streams = curves.map((c) => {
				const st: Stream = {
					lut: sample(c),
					inflow: c.inflow,
					color: c.color,
					u: new Float32Array(perCurve),
					v: new Float32Array(perCurve),
					off: new Float32Array(perCurve),
					big: new Uint8Array(perCurve)
				};
				for (let i = 0; i < perCurve; i++) {
					st.u[i] = Math.random();
					st.v[i] = 0.06 + Math.random() * 0.08;
					st.off[i] = gauss();
					st.big[i] = Math.random() < 0.15 ? 1 : 0;
				}
				return st;
			});
		};

		let raf = 0;
		let last = 0;
		let visible = false;
		const FRAME = 1000 / 60;
		// Adaptive load: average frame time over ~1 s; drop particles if the device struggles
		let slowAvg = FRAME;

		/** Draw one stream's particles whose color matches `colored` (two passes = few fillStyle changes). */
		const pass = (st: Stream, colored: boolean, step: number, move: boolean) => {
			const lut = st.lut;
			for (let i = 0; i < active; i++) {
				if (move) {
					let u = st.u[i] + st.v[i] * step;
					if (u > 1) {
						u -= 1;
						st.off[i] = gauss();
					}
					st.u[i] = u;
				}
				const t = st.u[i];
				const isColored = !!st.color && t > 0.25;
				if (isColored !== colored) continue;
				const f = t * (SAMPLES - 1);
				const k = f | 0;
				const j = (Math.min(k, SAMPLES - 2)) * 4;
				const fr = f - k;
				const x0 = lut[j] + (lut[j + 4] - lut[j]) * fr;
				const y0 = lut[j + 1] + (lut[j + 5] - lut[j + 1]) * fr;
				// Spread: wide and noisy far from the hub, tight close to it
				const spread = st.inflow ? 26 * (1 - t) * Math.sqrt(1 - t) + 1.5 : 3 + 12 * t * t;
				const o = st.off[i] * spread;
				let a = st.inflow ? 0.25 + 0.6 * t : 0.85 - 0.45 * t;
				if (st.inflow && t > 0.93) a *= (1 - t) / 0.07;
				if (!st.inflow && t < 0.05) a *= t / 0.05;
				ctx.globalAlpha = a;
				const sz = st.big[i] ? 2 : 1.2;
				ctx.fillRect(x0 + lut[j + 2] * o, y0 + lut[j + 3] * o, sz, sz);
			}
		};

		const draw = (now: number) => {
			raf = requestAnimationFrame(draw);
			const dt = now - last;
			if (dt < FRAME - 1.5) return;
			last = now;
			slowAvg = slowAvg * 0.95 + Math.min(dt, 100) * 0.05;
			if (slowAvg > 26 && active > perCurve * 0.4) {
				active = Math.floor(active * 0.8);
				slowAvg = FRAME;
			}
			const step = Math.min(dt, 50) / 1000;
			ctx.clearRect(0, 0, W, H);
			ctx.globalAlpha = 0.35;
			for (const { path, color } of mobileConnectors) {
				ctx.strokeStyle = color || ink;
				ctx.stroke(path);
			}
			for (const st of streams) {
				ctx.fillStyle = ink;
				pass(st, false, step, true);
				if (st.color) {
					ctx.fillStyle = st.color;
					pass(st, true, step, false);
				}
			}
			ctx.globalAlpha = 1;
		};

		const start = () => {
			if (raf || !visible || document.hidden) return;
			last = performance.now();
			raf = requestAnimationFrame(draw);
		};
		const stop = () => {
			cancelAnimationFrame(raf);
			raf = 0;
		};

		readColor();
		layout();
		const ro = new ResizeObserver(() => layout());
		ro.observe(wrap);
		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			if (visible) start();
			else stop();
		});
		io.observe(wrap);
		// Theme switch changes the particle color
		const mo = new MutationObserver(() => requestAnimationFrame(readColor));
		mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
		const onVis = () => (document.hidden ? stop() : start());
		document.addEventListener('visibilitychange', onVis);
		return () => {
			stop();
			ro.disconnect();
			io.disconnect();
			mo.disconnect();
			document.removeEventListener('visibilitychange', onVis);
		};
	});
</script>

{#if narrow}
	<p class="eyebrow mb-1 text-center" aria-hidden="true">video mentah</p>
{/if}

<div bind:this={wrap} class="relative h-[clamp(21rem,114vw,29rem)] w-full sm:h-[520px]" role="img" aria-label="Video mentah masuk ke framix dan keluar sebagai: jeda dibuang, caption per kata, sound effect, render 60 fps.">
	<canvas bind:this={canvas} class="text-foreground absolute inset-0 size-full" aria-hidden="true"></canvas>

	<div
		class="absolute left-1/2 aspect-9/16 -translate-x-1/2 -translate-y-1/2 rounded-[1.5rem] border-[6px] border-neutral-900 bg-neutral-950 shadow-xl ring-1 ring-neutral-600"
		style:top={`${phoneCenterY * 100}%`}
		style:width={`${phoneWidth}px`}
		aria-hidden="true"
	>
		<HubReel />
	</div>

	<!-- Output labels at the end of each stream -->
	{#if !narrow}
		<span class="eyebrow absolute top-3 left-0" aria-hidden="true">video mentah</span>
		{#each OUTPUTS as o, i (o.title)}
			{#if labelPos[i]}
				<div class="absolute -translate-y-1/2 pl-3" style="left:{labelPos[i].x}%; top:{labelPos[i].y}%" aria-hidden="true">
					<p class="text-[15px] font-semibold" style:color={o.css || null}>{o.title}</p>
					<p class="text-muted-foreground text-xs">{o.sub}</p>
				</div>
			{/if}
		{/each}
	{/if}
</div>

{#if narrow}
	<ul class="grid grid-cols-4 text-center" aria-hidden="true">
		{#each OUTPUTS as o (o.title)}
			<li class="min-w-0 px-1">
				<span class="mx-auto mb-1.5 block size-1.5 rounded-full bg-current" style:color={o.rgb ? `rgb(${o.rgb})` : null}></span>
				<p class="text-xs leading-tight font-semibold" style:color={o.css || null}>{o.title}</p>
				<p class="text-muted-foreground mt-0.5 text-[11px] leading-tight">{o.sub}</p>
			</li>
		{/each}
	</ul>
{/if}

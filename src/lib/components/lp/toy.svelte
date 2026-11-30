<script lang="ts">
	import { onMount } from 'svelte';

	/**
	 * A box of Bauhaus shapes with real weight: they drop in, bounce off each other, hop when tapped,
	 * can be thrown, and jump when the page scrolls. Circles-only physics for ~8 bodies, transforms only;
	 * the loop stops as soon as everything rests or the box is off screen.
	 */
	let { seed = 0, colors = ['#f2b705', '#d72b1f', '#f2e9dc', '#141414'], class: cls = '' }: { seed?: number; colors?: string[]; class?: string } = $props();

	const KINDS = ['circle', 'square', 'quarter', 'tri'];
	const SIZES = [1, 0.72, 0.86, 0.62, 0.78, 0.94, 0.6, 0.7];
	const shapes = $derived(SIZES.map((size, i) => ({ size, kind: KINDS[(i + seed) % 4], color: colors[(i * 3 + seed) % colors.length] })));

	type Body = { el: HTMLElement; x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; held: boolean };
	let box: HTMLDivElement;

	onMount(() => {
		const bodies: Body[] = [];
		let W = 0;
		let H = 0;
		let raf = 0;
		let last = 0;
		let calm = 0;
		/** Piles can tremble forever: whatever happens, sleep a few seconds after the last push */
		let until = 0;
		let visible = false;
		let started = false;

		const measure = () => {
			W = box.clientWidth;
			H = box.clientHeight;
			const base = Math.min(58, Math.max(34, W * 0.09));
			bodies.forEach((b, i) => {
				b.r = base * SIZES[i];
				b.el.style.width = b.el.style.height = `${b.r * 2}px`;
			});
		};
		[...box.children].forEach((el) =>
			bodies.push({ el: el as HTMLElement, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, r: 30, held: false })
		);

		const draw = () => {
			for (const b of bodies) b.el.style.transform = `translate3d(${b.x - b.r}px,${b.y - b.r}px,0) rotate(${b.a}rad)`;
		};
		const wake = () => {
			calm = 0;
			until = performance.now() + 5000;
			if (!raf && visible) {
				last = performance.now();
				raf = requestAnimationFrame(step);
			}
		};

		function step(now: number) {
			raf = 0;
			const dt = Math.min(0.032, (now - last) / 1000);
			last = now;
			let energy = 0;
			for (const b of bodies) {
				if (b.held) continue;
				b.vy += 1900 * dt;
				b.x += b.vx * dt;
				b.y += b.vy * dt;
				b.a += b.va * dt;
				b.vx *= 1 - 0.5 * dt;
				if (b.x < b.r) ((b.x = b.r), (b.vx = Math.abs(b.vx) * 0.6));
				if (b.x > W - b.r) ((b.x = W - b.r), (b.vx = -Math.abs(b.vx) * 0.6));
				if (b.y > H - b.r) {
					b.y = H - b.r;
					b.vy = b.vy > 90 ? -b.vy * 0.52 : 0;
					b.vx *= 1 - 2.5 * dt;
					b.va = b.vx / b.r; // roll along the floor
				}
			}
			for (let i = 0; i < bodies.length; i++)
				for (let j = i + 1; j < bodies.length; j++) {
					const p = bodies[i];
					const q = bodies[j];
					const dx = q.x - p.x;
					const dy = q.y - p.y;
					const d = Math.hypot(dx, dy) || 0.01;
					const over = (p.r + q.r) * 0.94 - d;
					if (over <= 0) continue;
					const nx = dx / d;
					const ny = dy / d;
					const share = p.held ? 0 : q.held ? 1 : 0.5;
					p.x -= nx * over * share;
					p.y -= ny * over * share;
					q.x += nx * over * (1 - share);
					q.y += ny * over * (1 - share);
					const rel = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
					if (rel >= 0) continue;
					const k = rel * 0.75;
					if (!p.held) ((p.vx += nx * k), (p.vy += ny * k), (p.va += (ny * k) / 120));
					if (!q.held) ((q.vx -= nx * k), (q.vy -= ny * k), (q.va -= (ny * k) / 120));
				}
			for (const b of bodies) energy = Math.max(energy, b.held ? 999 : Math.abs(b.vx) + Math.abs(b.vy));
			draw();
			calm = energy < 34 ? calm + 1 : 0;
			if (visible && calm < 30 && now < until) raf = requestAnimationFrame(step);
		}

		const drop = () => {
			started = true;
			bodies.forEach((b, i) => {
				b.x = W * (0.12 + (0.76 * ((i * 5) % 8)) / 7);
				b.y = -b.r - i * 90 - 20;
				b.vx = ((i % 3) - 1) * 120;
				b.vy = 0;
				b.va = ((i % 5) - 2) * 1.4;
				b.el.style.opacity = '1';
			});
			wake();
		};

		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			if (!visible) {
				cancelAnimationFrame(raf);
				raf = 0;
				return;
			}
			measure();
			started ? wake() : drop();
		});
		io.observe(box);

		const onResize = () => {
			measure();
			wake();
		};
		addEventListener('resize', onResize);

		// Scrolling shakes the box
		let lastY = scrollY;
		const onScroll = () => {
			const d = scrollY - lastY;
			lastY = scrollY;
			if (!visible || Math.abs(d) < 6) return;
			const kick = Math.max(-420, Math.min(420, d * 7));
			bodies.forEach((b, i) => {
				if (b.held || b.y < H - b.r * 4) return;
				b.vy -= Math.abs(kick) * (0.5 + (i % 4) * 0.2);
				b.vx += kick * ((i % 3) - 1) * 0.4;
			});
			wake();
		};
		addEventListener('scroll', onScroll, { passive: true });

		// Tap = hop, drag = throw (vertical swipes still scroll the page on touch)
		const onDown = (e: PointerEvent) => {
			const b = bodies.find((x) => x.el === e.currentTarget);
			if (!b) return;
			const r = box.getBoundingClientRect();
			b.held = true;
			let moved = 0;
			let px = e.clientX;
			let py = e.clientY;
			let pt = performance.now();
			b.el.setPointerCapture(e.pointerId);
			const move = (ev: PointerEvent) => {
				const t = performance.now();
				const dt = Math.max(0.008, (t - pt) / 1000);
				b.vx = (ev.clientX - px) / dt;
				b.vy = (ev.clientY - py) / dt;
				moved += Math.abs(ev.clientX - px) + Math.abs(ev.clientY - py);
				b.x = Math.max(b.r, Math.min(W - b.r, ev.clientX - r.left));
				b.y = Math.min(H - b.r, ev.clientY - r.top);
				px = ev.clientX;
				py = ev.clientY;
				pt = t;
				wake();
			};
			const up = () => {
				b.held = false;
				if (moved < 8) {
					b.vy = -760;
					b.vx = (Math.random() - 0.5) * 520;
					b.va = (Math.random() - 0.5) * 18;
				} else {
					b.vx = Math.max(-1500, Math.min(1500, b.vx));
					b.vy = Math.max(-1500, Math.min(1500, b.vy));
				}
				b.el.removeEventListener('pointermove', move);
				b.el.removeEventListener('pointerup', up);
				b.el.removeEventListener('pointercancel', up);
				wake();
			};
			b.el.addEventListener('pointermove', move);
			b.el.addEventListener('pointerup', up);
			b.el.addEventListener('pointercancel', up);
			wake();
		};
		bodies.forEach((b) => b.el.addEventListener('pointerdown', onDown));

		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			removeEventListener('resize', onResize);
			removeEventListener('scroll', onScroll);
		};
	});
</script>

<div bind:this={box} class="toy {cls}" aria-hidden="true">
	{#each shapes as s, i (i)}<span class="shape"><i class={s.kind} style="background:{s.color}"></i></span>{/each}
</div>

<style>
	.toy {
		pointer-events: none;
	}
	.shape {
		position: absolute;
		top: 0;
		left: 0;
		opacity: 0;
		pointer-events: auto;
		cursor: grab;
		touch-action: pan-y;
		user-select: none;
		will-change: transform;
	}
	.shape:active {
		cursor: grabbing;
	}
	.shape i {
		display: block;
		width: 100%;
		height: 100%;
	}
	.circle {
		border-radius: 50%;
	}
	.square {
		scale: 0.82;
		border-radius: 14%;
	}
	.quarter {
		scale: 0.9;
		border-radius: 0 100% 0 0;
	}
	.tri {
		clip-path: polygon(50% 6%, 98% 92%, 2% 92%);
	}
</style>

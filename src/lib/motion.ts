/**
 * Small Svelte actions for scroll and pointer motion. All of them only toggle attributes or CSS
 * variables; the actual movement is CSS (transform/opacity), so it stays on the compositor.
 */

/**
 * Reveal on scroll: sets `data-shown` the first time the node enters the viewport, then stops
 * observing. Pair with the `[data-reveal]` styles in app.css; `--d` sets a stagger delay.
 */
export function reveal(node: HTMLElement) {
	node.setAttribute('data-reveal', '');
	const io = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			node.setAttribute('data-shown', '');
			io.disconnect();
		},
		{ threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
	);
	io.observe(node);
	return {
		destroy() {
			io.disconnect();
		}
	};
}

/**
 * 3D tilt toward the pointer (mouse only). Writes --rx / --ry (degrees) at most once per frame;
 * the `.tilt` styles in app.css turn them into a transform.
 */
export function tilt(node: HTMLElement, max = 6) {
	if (typeof matchMedia === 'undefined' || !matchMedia('(pointer: fine)').matches) return;
	node.classList.add('tilt');
	let raf = 0;
	let x = 0;
	let y = 0;
	const apply = () => {
		raf = 0;
		const r = node.getBoundingClientRect();
		const px = (x - r.left) / r.width - 0.5;
		const py = (y - r.top) / r.height - 0.5;
		node.style.setProperty('--ry', `${(px * max * 2).toFixed(2)}deg`);
		node.style.setProperty('--rx', `${(-py * max * 2).toFixed(2)}deg`);
	};
	const move = (e: PointerEvent) => {
		x = e.clientX;
		y = e.clientY;
		if (!raf) raf = requestAnimationFrame(apply);
	};
	const leave = () => {
		cancelAnimationFrame(raf);
		raf = 0;
		node.style.setProperty('--rx', '0deg');
		node.style.setProperty('--ry', '0deg');
	};
	node.addEventListener('pointermove', move);
	node.addEventListener('pointerleave', leave);
	return {
		destroy() {
			cancelAnimationFrame(raf);
			node.removeEventListener('pointermove', move);
			node.removeEventListener('pointerleave', leave);
		}
	};
}

/**
 * Count up from 0 to `value` the first time the node scrolls into view (≈0.9 s, ease-out).
 * `format` turns the running number into text (e.g. rupiah); the final text is exact.
 */
export function countUp(node: HTMLElement, opts: { value: number; format?: (n: number) => string; delay?: number }) {
	let { value, format = (n: number) => String(Math.round(n)), delay = 0 } = opts;
	let raf = 0;
	let started = false;
	let done = false;
	node.textContent = format(value); // correct text before JS animation (and for screen readers)
	const run = () => {
		started = true;
		const t0 = performance.now() + delay;
		const step = (now: number) => {
			const k = Math.min(1, Math.max(0, (now - t0) / 900));
			const eased = 1 - (1 - k) ** 3;
			node.textContent = k >= 1 ? format(value) : format(value * eased);
			if (k < 1) raf = requestAnimationFrame(step);
			else done = true;
		};
		raf = requestAnimationFrame(step);
	};
	const io = new IntersectionObserver(([e]) => {
		if (!e.isIntersecting || started) return;
		io.disconnect();
		node.textContent = format(0);
		run();
	});
	io.observe(node);
	return {
		update(next: typeof opts) {
			value = next.value;
			format = next.format ?? format;
			delay = next.delay ?? 0;
			// Not started yet, or already finished: show the new value now (mid-run, the next frame picks it up)
			if (!started || done) node.textContent = format(value);
		},
		destroy() {
			cancelAnimationFrame(raf);
			io.disconnect();
		}
	};
}

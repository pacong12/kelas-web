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

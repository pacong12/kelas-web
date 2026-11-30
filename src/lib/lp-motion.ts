/**
 * Scroll motion for /lp, in plain JS so it also runs where CSS scroll timelines don't (older iPhones,
 * in-app browsers). Each action only writes a CSS variable, at most once per frame, and only while its
 * element is on screen.
 */

/** Calls `fn` on scroll/resize while the node is near the screen. */
function whileVisible(node: HTMLElement, fn: () => void, target: HTMLElement | Window = window) {
	let raf = 0;
	const tick = () => {
		raf ||= requestAnimationFrame(() => {
			raf = 0;
			fn();
		});
	};
	const io = new IntersectionObserver(
		([e]) => {
			if (e.isIntersecting) {
				target.addEventListener('scroll', tick, { passive: true });
				addEventListener('resize', tick);
				tick();
			} else {
				target.removeEventListener('scroll', tick);
				removeEventListener('resize', tick);
			}
		},
		{ rootMargin: '15% 0px' }
	);
	io.observe(node);
	return {
		destroy() {
			io.disconnect();
			cancelAnimationFrame(raf);
			target.removeEventListener('scroll', tick);
			removeEventListener('resize', tick);
		}
	};
}

/** Writes --p: 0 when the node enters at the bottom of the screen, 1 when its middle reaches `to` (0–1 of the screen height). */
export function scrub(node: HTMLElement, to = 0.5) {
	return whileVisible(node, () => {
		const r = node.getBoundingClientRect();
		const start = innerHeight;
		const end = innerHeight * to - r.height / 2;
		const p = (start - r.top) / (start - end);
		node.style.setProperty('--p', Math.min(1, Math.max(0, p)).toFixed(3));
	});
}

/** Writes --s: how far the node has travelled through the screen, −1 (below) to 1 (above). */
export function drift(node: HTMLElement) {
	return whileVisible(node, () => {
		const r = node.getBoundingClientRect();
		const s = 1 - (2 * (r.top + r.height)) / (innerHeight + r.height);
		node.style.setProperty('--s', Math.min(1, Math.max(-1, s)).toFixed(3));
	});
}

/** Horizontal card list: writes --k on each child, −1…1 from the center of the list. */
export function carousel(node: HTMLElement) {
	return whileVisible(
		node,
		() => {
			const mid = node.scrollLeft + node.clientWidth / 2;
			for (const c of node.children as HTMLCollectionOf<HTMLElement>) {
				const k = (c.offsetLeft + c.offsetWidth / 2 - mid) / node.clientWidth;
				c.style.setProperty('--k', Math.min(1, Math.max(-1, k)).toFixed(3));
			}
		},
		node
	);
}

/**
 * Entrance: marks the node `data-in` when it comes on screen. Only nodes still below the screen are
 * hidden first (`data-wait`), so nothing already visible flashes when a prerendered page wakes up.
 */
export function enter(node: HTMLElement) {
	if (node.getBoundingClientRect().top < innerHeight) return;
	node.setAttribute('data-wait', '');
	const io = new IntersectionObserver(
		([e]) => {
			if (!e.isIntersecting) return;
			io.disconnect();
			node.removeAttribute('data-wait');
			node.setAttribute('data-in', '');
		},
		{ rootMargin: '0px 0px -12% 0px' }
	);
	io.observe(node);
	return { destroy: () => io.disconnect() };
}

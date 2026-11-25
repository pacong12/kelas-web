/**
 * Svelte action: sets `data-inview` on the node while it is on screen. CSS uses it to run looping
 * animations only when they can be seen, so off-screen sections cost nothing.
 */
export function inview(node: HTMLElement) {
	const io = new IntersectionObserver(([entry]) => node.toggleAttribute('data-inview', entry.isIntersecting), {
		rootMargin: '80px'
	});
	io.observe(node);
	return {
		destroy() {
			io.disconnect();
		}
	};
}

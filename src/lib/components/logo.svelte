<script lang="ts">
	import { cn } from '$lib/utils.js';

	/**
	 * framix mark: a blue square split by a black cross, with a red sun (top left) and a yellow
	 * triangle (bottom right). Fixed brand colors, readable on both light and dark backgrounds.
	 */
	let { class: className, title = 'framix' }: { class?: string; title?: string } = $props();
</script>

<svg viewBox="0 0 100 100" role="img" aria-label={title} class={cn('size-7 shrink-0', className)}>
	<rect width="100" height="100" fill="#1E3F8F" />
	<circle cx="28.5" cy="28.5" r="20.5" fill="#D72B1F" />
	<path d="M100 51.5V100H51.5Z" fill="#F2B705" />
	<path d="M48.2 0h3.6v100h-3.6zM0 48.2h100v3.6H0z" fill="#141414" />
</svg>

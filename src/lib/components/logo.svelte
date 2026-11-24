<script lang="ts">
	import { cn } from '$lib/utils.js';

	/**
	 * Kelas brand mark: a "K" whose arms form a play chevron (video classes).
	 * Colors come from the theme tokens, so it follows light/dark mode automatically.
	 */
	let { class: className, title = 'Kelas' }: { class?: string; title?: string } = $props();
</script>

<svg viewBox="0 0 32 32" role="img" aria-label={title} class={cn('size-7 shrink-0', className)}>
	<rect width="32" height="32" rx="8" class="fill-primary" />
	<g class="stroke-primary-foreground" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
		<path d="M11 8.5v15" />
		<path d="M21.5 8.5 14.5 16l7 7.5" />
	</g>
	<circle cx="21.5" cy="16" r="2" class="fill-primary-foreground" />
</svg>

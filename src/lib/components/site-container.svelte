<script lang="ts">
	import { auth } from '$lib/auth.svelte.js';
	import { cn } from '$lib/utils.js';
	import type { Snippet } from 'svelte';

	/**
	 * Content wrapper for public pages: signed in they render inside the sidebar shell (which already
	 * pads its content); signed out they need their own centered container.
	 */
	let { children, class: className }: { children: Snippet; class?: string } = $props();
</script>

<div class={cn('flex flex-col gap-6', !auth.user && 'mx-auto w-full max-w-6xl px-4 py-10', className)}>
	{@render children()}
</div>

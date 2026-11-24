<script lang="ts">
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children?: Snippet } = $props();
</script>

<Alert.Root>
	<CircleCheckIcon class="text-emerald-600 dark:text-emerald-400" />
	<Alert.Title>{title}</Alert.Title>
	{#if children}
		<Alert.Description>{@render children()}</Alert.Description>
	{/if}
</Alert.Root>

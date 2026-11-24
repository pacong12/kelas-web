<script lang="ts">
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import { ApiError } from '$lib/api.js';

	/** Renders an error (ApiError, Error or string). Nothing is shown when `error` is empty. */
	let { error, class: className }: { error: unknown; class?: string } = $props();

	const apiError = $derived(error instanceof ApiError ? error : null);
	const message = $derived(error instanceof Error ? error.message : error ? String(error) : '');
</script>

{#if message}
	<Alert.Root variant="destructive" class={className}>
		<CircleAlertIcon />
		<Alert.Title>{message}</Alert.Title>
		{#if apiError?.errors.length || (apiError?.requestId && apiError.status >= 500)}
			<Alert.Description>
				{#if apiError.errors.length}
					<ul class="list-disc pl-4">
						{#each apiError.errors as e (e)}<li>{e}</li>{/each}
					</ul>
				{/if}
				{#if apiError.requestId && apiError.status >= 500}
					<p>Kode laporan: <code>{apiError.requestId}</code></p>
				{/if}
			</Alert.Description>
		{/if}
	</Alert.Root>
{/if}

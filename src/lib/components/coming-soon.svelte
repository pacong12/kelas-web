<script lang="ts">
	import ConstructionIcon from '@lucide/svelte/icons/construction';
	import * as Empty from '$lib/components/ui/empty/index.js';

	/** Placeholder for pages that exist in the navigation but are not built yet. */
	let { title, description = 'Halaman ini segera hadir.' }: { title: string; description?: string } = $props();
</script>

<svelte:head><title>{title} · framix</title></svelte:head>

<Empty.Root class="border border-dashed">
	<Empty.Header>
		<Empty.Media variant="icon"><ConstructionIcon /></Empty.Media>
		<Empty.Title>{title}</Empty.Title>
		<Empty.Description>{description}</Empty.Description>
	</Empty.Header>
</Empty.Root>

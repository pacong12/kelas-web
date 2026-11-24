<script lang="ts">
	import * as ToggleGroup from '$lib/components/ui/toggle-group/index.js';

	/** Single-choice filter: "Semua" (`allLabel`) plus one chip per option. `value` is '' for "Semua". */
	let {
		options,
		value = $bindable(''),
		label,
		allLabel = 'Semua'
	}: { options: { value: string; label: string }[]; value?: string; label: string; allLabel?: string } = $props();
</script>

<ToggleGroup.Root
	type="single"
	variant="outline"
	size="sm"
	spacing={2}
	class="flex-wrap"
	aria-label={label}
	bind:value={() => value || 'all', (v) => (value = !v || v === 'all' ? '' : v)}
>
	<ToggleGroup.Item value="all">{allLabel}</ToggleGroup.Item>
	{#each options as o (o.value)}<ToggleGroup.Item value={o.value}>{o.label}</ToggleGroup.Item>{/each}
</ToggleGroup.Root>

<script lang="ts">
	import * as Select from '$lib/components/ui/select/index.js';
	import { getProductState } from '$lib/admin/product-context.svelte.js';
	import { tierOptions } from '$lib/admin/tiers.js';
	import type { AdminPlan } from '$lib/admin/types.js';

	/**
	 * Which plans unlock something (module, lesson, prompt, …), by plan name. `value` is the minimum
	 * tier as a string. Plans come from the class being edited unless passed in.
	 */
	let { id, value = $bindable('1'), plans }: { id: string; value?: string; plans?: AdminPlan[] } = $props();

	const ps = getProductState();
	const options = $derived(tierOptions(plans ?? ps?.product?.plans ?? [], Number(value) || undefined));
</script>

<Select.Root type="single" bind:value>
	<Select.Trigger {id} class="w-full sm:w-56">{options.find((o) => o.value === value)?.label ?? 'Semua paket'}</Select.Trigger>
	<Select.Content>
		{#each options as o (o.value)}<Select.Item value={o.value} label={o.label} />{/each}
	</Select.Content>
</Select.Root>

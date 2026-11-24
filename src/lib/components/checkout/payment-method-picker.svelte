<script lang="ts">
	import * as Field from '$lib/components/ui/field/index.js';
	import * as RadioGroup from '$lib/components/ui/radio-group/index.js';
	import { groupPaymentMethods } from '$lib/payment-methods.js';
	import type { PaymentMethod } from '$lib/types.js';

	let {
		methods,
		value = $bindable(''),
		error = null,
		disabled = false
	}: { methods: PaymentMethod[]; value?: string; error?: string | null; disabled?: boolean } = $props();

	const groups = $derived(groupPaymentMethods(methods));
</script>

<RadioGroup.Root bind:value {disabled} aria-invalid={!!error || undefined} aria-label="Metode pembayaran">
	<Field.Group class="gap-5">
		{#each groups as g (g.group)}
			<Field.Set>
				<Field.Legend variant="label">{g.label}</Field.Legend>
				<div class="grid gap-2 sm:grid-cols-2">
					{#each g.items as m (m.code)}
						<Field.Label for="pm-{m.code}">
							<Field.Field orientation="horizontal">
								<RadioGroup.Item value={m.code} id="pm-{m.code}" aria-label={m.name} />
								<Field.Content>
									<Field.Title>{m.name}</Field.Title>
								</Field.Content>
							</Field.Field>
						</Field.Label>
					{/each}
				</div>
			</Field.Set>
		{/each}
	</Field.Group>
</RadioGroup.Root>
{#if error}<Field.Error class="mt-2">{error}</Field.Error>{/if}

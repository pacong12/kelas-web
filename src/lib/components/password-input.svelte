<script lang="ts">
	import EyeIcon from '@lucide/svelte/icons/eye';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';

	let {
		value = $bindable(''),
		id,
		autocomplete = 'current-password',
		minlength,
		invalid = false,
		describedby,
		onblur
	}: {
		value?: string;
		id: string;
		autocomplete?: 'current-password' | 'new-password';
		minlength?: number;
		invalid?: boolean;
		describedby?: string;
		onblur?: () => void;
	} = $props();

	let show = $state(false);
</script>

<InputGroup.Root>
	<InputGroup.Input
		{id}
		type={show ? 'text' : 'password'}
		bind:value
		{autocomplete}
		{minlength}
		maxlength={200}
		required
		aria-invalid={invalid || undefined}
		aria-describedby={describedby}
		{onblur}
	/>
	<InputGroup.Addon align="inline-end">
		<InputGroup.Button
			size="icon-xs"
			onclick={() => (show = !show)}
			aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}
		>
			{#if show}<EyeOffIcon />{:else}<EyeIcon />{/if}
		</InputGroup.Button>
	</InputGroup.Addon>
</InputGroup.Root>

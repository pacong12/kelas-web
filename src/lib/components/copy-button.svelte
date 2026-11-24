<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import { toast } from 'svelte-sonner';
	import { Button, type ButtonSize, type ButtonVariant } from '$lib/components/ui/button/index.js';

	let {
		value,
		label = 'Salin',
		variant = 'outline',
		size = 'sm'
	}: { value: string; label?: string; variant?: ButtonVariant; size?: ButtonSize } = $props();

	let copied = $state(false);

	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			copied = true;
			toast.success('Disalin ke clipboard.');
			setTimeout(() => (copied = false), 1500);
		} catch {
			toast.error('Tidak bisa menyalin. Salin manual, ya.');
		}
	}
</script>

<!-- Icon-only (label="") still needs a name for screen readers -->
<Button {variant} {size} onclick={copy} aria-label={label ? undefined : copied ? 'Disalin' : 'Salin'}>
	{#if copied}<CheckIcon />{:else}<CopyIcon />{/if}
	{label}
</Button>

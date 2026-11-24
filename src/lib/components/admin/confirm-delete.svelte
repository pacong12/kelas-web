<script lang="ts">
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
	import { Button } from '$lib/components/ui/button/index.js';

	/** A delete button that asks first. `icon` renders it as an icon button. */
	let {
		title,
		description = 'Tidak bisa dibatalkan.',
		icon = false,
		ondelete
	}: { title: string; description?: string; icon?: boolean; ondelete: () => void } = $props();
</script>

<AlertDialog.Root>
	<AlertDialog.Trigger>
		{#snippet child({ props })}
			{#if icon}
				<Button {...props} variant="ghost" size="icon-sm" aria-label={title}><Trash2Icon /></Button>
			{:else}
				<Button {...props} variant="ghost" size="sm">Hapus</Button>
			{/if}
		{/snippet}
	</AlertDialog.Trigger>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{title}?</AlertDialog.Title>
			<AlertDialog.Description>{description}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
			<AlertDialog.Action onclick={ondelete}>Hapus</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

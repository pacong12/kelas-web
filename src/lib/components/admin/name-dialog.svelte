<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';

	/** Small dialog asking for one name (a prompt category, a download group, …). */
	let {
		open = $bindable(false),
		title,
		label,
		value = '',
		onsave
	}: { open?: boolean; title: string; label: string; value?: string; onsave: (name: string) => Promise<void> } = $props();

	let name = $state('');
	let saving = $state(false);
	let error = $state<unknown>(null);
	let submitted = $state(false);
	const invalid = $derived(submitted && !name.trim() ? 'Wajib diisi.' : null);

	$effect(() => {
		if (open) {
			name = value;
			submitted = false;
			error = null;
		}
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (invalid) return;
		saving = true;
		error = null;
		try {
			await onsave(name.trim());
			open = false;
		} catch (err) {
			error = err;
		} finally {
			saving = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header><Dialog.Title>{title}</Dialog.Title></Dialog.Header>
		<form id="name-dialog-form" novalidate onsubmit={submit}>
			<Field.Group>
				<ErrorAlert {error} />
				<Field.Field data-invalid={!!invalid || undefined}>
					<Field.Label for="name-dialog-input">{label}</Field.Label>
					<Input id="name-dialog-input" bind:value={name} maxlength={200} aria-invalid={!!invalid || undefined} />
					{#if invalid}<Field.Error>{invalid}</Field.Error>{/if}
				</Field.Field>
			</Field.Group>
		</form>
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="name-dialog-form" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

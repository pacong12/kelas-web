<script lang="ts">
	import DownloadIcon from '@lucide/svelte/icons/download';
	import TrashIcon from '@lucide/svelte/icons/trash-2';
	import { goto } from '$app/navigation';
	import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PasswordInput from '$lib/components/password-input.svelte';
	import { api } from '$lib/api.js';
	import { forgetSession } from '$lib/auth.svelte.js';

	let exporting = $state(false);
	let exportError = $state<unknown>(null);

	let dialogOpen = $state(false);
	let password = $state('');
	let deleting = $state(false);
	let deleteError = $state<unknown>(null);

	/** Personal data copy (UU PDP), downloaded as a JSON file. */
	async function exportData() {
		exporting = true;
		exportError = null;
		try {
			const data = await api('/auth/me/data');
			const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
			const a = document.createElement('a');
			a.href = URL.createObjectURL(blob);
			a.download = `data-pribadi-${new Date().toISOString().slice(0, 10)}.json`;
			a.click();
			URL.revokeObjectURL(a.href);
		} catch (err) {
			exportError = err;
		} finally {
			exporting = false;
		}
	}

	async function deleteAccount(e: SubmitEvent) {
		e.preventDefault();
		deleting = true;
		deleteError = null;
		try {
			await api('/auth/me/delete', { body: { password } });
			dialogOpen = false;
			forgetSession();
			await goto('/');
		} catch (err) {
			deleteError = err;
		} finally {
			deleting = false;
		}
	}

	$effect(() => {
		// Reset the confirmation form whenever the dialog closes
		if (!dialogOpen) {
			password = '';
			deleteError = null;
		}
	});
</script>

<Card.Root>
	<Card.Content class="flex flex-col gap-4">
		<ErrorAlert error={exportError} />
		<Item.Group class="gap-4">
			<Item.Root variant="outline">
				<Item.Media variant="icon"><DownloadIcon /></Item.Media>
				<Item.Content>
					<Item.Title>Unduh data saya</Item.Title>
					<Item.Description>Profil, akses kelas, pembelian, progres, dan perangkat login (JSON).</Item.Description>
				</Item.Content>
				<Item.Actions>
					<Button variant="outline" size="sm" onclick={exportData} disabled={exporting}>
						{#if exporting}<Spinner />{/if} Unduh
					</Button>
				</Item.Actions>
			</Item.Root>

			<Item.Root variant="outline">
				<Item.Media variant="icon"><TrashIcon /></Item.Media>
				<Item.Content>
					<Item.Title>Hapus akun</Item.Title>
					<Item.Description>Data pribadi dihapus permanen. Tidak bisa dibatalkan.</Item.Description>
				</Item.Content>
				<Item.Actions>
					<AlertDialog.Root bind:open={dialogOpen}>
						<AlertDialog.Trigger>
							{#snippet child({ props })}
								<Button {...props} variant="destructive" size="sm">Hapus…</Button>
							{/snippet}
						</AlertDialog.Trigger>
						<AlertDialog.Content>
							<form class="contents" onsubmit={deleteAccount}>
								<AlertDialog.Header>
									<AlertDialog.Title>Hapus akun secara permanen?</AlertDialog.Title>
									<AlertDialog.Description>
										Nama, email, nomor HP, progres, dan akses kelas dihapus. Catatan transaksi tetap disimpan tanpa
										identitas untuk pembukuan.
									</AlertDialog.Description>
								</AlertDialog.Header>
								<ErrorAlert error={deleteError} />
								<Field.Field>
									<Field.Label for="delete-password">Masukkan password untuk konfirmasi</Field.Label>
									<PasswordInput id="delete-password" bind:value={password} />
								</Field.Field>
								<AlertDialog.Footer>
									<AlertDialog.Cancel type="button" disabled={deleting}>Batal</AlertDialog.Cancel>
									<!-- A plain submit button: AlertDialog.Action would close the dialog before the request finishes -->
									<Button type="submit" variant="destructive" disabled={deleting || !password}>
										{#if deleting}<Spinner />{/if} Hapus permanen
									</Button>
								</AlertDialog.Footer>
							</form>
						</AlertDialog.Content>
					</AlertDialog.Root>
				</Item.Actions>
			</Item.Root>
		</Item.Group>
	</Card.Content>
</Card.Root>

<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { nameError } from '$lib/validation.js';

	let name = $state(auth.user?.name ?? '');
	let phone = $state(auth.user?.phone ?? '');
	const nameInvalid = $derived(nameError(name));
	const phoneInvalid = $derived(
		phone.trim() && !/^\+?[0-9]{8,15}$/.test(phone.trim()) ? 'Nomor HP 8–15 angka, boleh diawali +.' : null
	);
	let busy = $state(false);
	let error = $state<unknown>(null);

	const dirty = $derived(name.trim() !== auth.user?.name || (phone.trim() || null) !== auth.user?.phone);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (nameInvalid || phoneInvalid) return;
		busy = true;
		error = null;
		try {
			// Empty phone → null removes the number
			const res = await api<{ name: string; phone: string | null }>('/auth/me', {
				method: 'PATCH',
				body: { name: name.trim(), phone: phone.trim() || null }
			});
			if (auth.user) {
				auth.user.name = res.name;
				auth.user.phone = res.phone;
			}
			toast.success('Profil disimpan.');
		} catch (err) {
			error = err;
		} finally {
			busy = false;
		}
	}
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>Profil</Card.Title>
	</Card.Header>
	<Card.Content class="flex flex-col gap-4">
		<ErrorAlert {error} />
		<form novalidate id="profile-form" onsubmit={submit}>
			<Field.Group>
				<div class="grid gap-6 sm:grid-cols-2">
					<Field.Field data-invalid={!!nameInvalid || undefined}>
						<Field.Label for="name">Nama</Field.Label>
						<Input
							id="name"
							bind:value={name}
							autocomplete="name"
							maxlength={120}
							required
							aria-invalid={!!nameInvalid || undefined}
						/>
						{#if nameInvalid}<Field.Error>{nameInvalid}</Field.Error>{/if}
					</Field.Field>
					<Field.Field data-invalid={!!phoneInvalid || undefined}>
						<Field.Label for="phone">Nomor HP</Field.Label>
						<Input
							id="phone"
							type="tel"
							bind:value={phone}
							autocomplete="tel"
							placeholder="08123456789"
							aria-invalid={!!phoneInvalid || undefined}
						/>
						{#if phoneInvalid}
							<Field.Error>{phoneInvalid}</Field.Error>
						{:else}
							<Field.Description>Opsional. Hanya angka, boleh diawali +.</Field.Description>
						{/if}
					</Field.Field>
				</div>
				<Field.Field>
					<Field.Label for="email">Email</Field.Label>
					<Input id="email" value={auth.user?.email} disabled />
					<Field.Description>
						{auth.user?.emailVerified ? 'Terverifikasi.' : 'Belum terverifikasi.'} Email tidak bisa diubah sendiri.
					</Field.Description>
				</Field.Field>
			</Field.Group>
		</form>
	</Card.Content>
	<Card.Footer>
		<Button type="submit" form="profile-form" disabled={busy || !dirty}>
			{#if busy}<Spinner />{/if} Simpan
		</Button>
	</Card.Footer>
</Card.Root>

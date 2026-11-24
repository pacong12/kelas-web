<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import AuthCard from '$lib/components/auth-card.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import SuccessAlert from '$lib/components/success-alert.svelte';
	import { api } from '$lib/api.js';
	import { emailError } from '$lib/validation.js';

	let email = $state(page.url.searchParams.get('email') ?? '');
	/** Set on the first submit attempt: field errors show from then on. */
	let submitted = $state(false);
	const emailInvalid = $derived(submitted ? emailError(email) : null);
	let busy = $state(false);
	let sent = $state(false);
	let error = $state<unknown>(null);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (emailError(email)) return;
		busy = true;
		error = null;
		try {
			// Always 204, registered or not
			await api('/auth/forgot-password', { body: { email: email.trim() }, auth: false });
			sent = true;
		} catch (err) {
			error = err;
		} finally {
			busy = false;
		}
	}
</script>

<AuthCard title="Lupa password" description="Kami kirim tautan untuk mengatur password baru.">
	{#if sent}
		<SuccessAlert title="Cek email kamu">
			Bila <strong>{email}</strong> terdaftar, tautan atur password sudah dikirim dan berlaku 2 jam. Periksa juga folder spam.
		</SuccessAlert>
		<Button variant="outline" class="w-full" onclick={() => (sent = false)}>Kirim ulang</Button>
	{:else}
		<ErrorAlert {error} />
		<form novalidate onsubmit={submit}>
			<Field.Group>
				<Field.Field data-invalid={!!emailInvalid || undefined}>
					<Field.Label for="email">Email</Field.Label>
					<Input
						id="email"
						type="email"
						bind:value={email}
						autocomplete="email"
						required
						aria-invalid={!!emailInvalid || undefined}
					/>
					{#if emailInvalid}<Field.Error>{emailInvalid}</Field.Error>{/if}
				</Field.Field>
				<Button type="submit" class="w-full" disabled={busy}>
					{#if busy}<Spinner />{/if} Kirim tautan
				</Button>
			</Field.Group>
		</form>
	{/if}

	{#snippet footer()}
		<Button variant="link" class="h-auto p-0" href="/login">Kembali ke halaman masuk</Button>
	{/snippet}
</AuthCard>

<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import AuthCard from '$lib/components/auth-card.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PasswordInput from '$lib/components/password-input.svelte';
	import PasswordRequirements from '$lib/components/password-requirements.svelte';
	import SuccessAlert from '$lib/components/success-alert.svelte';
	import { api } from '$lib/api.js';
	import { auth, forgetSession } from '$lib/auth.svelte.js';
	import { isStrongPassword } from '$lib/password-policy.js';

	// Used both for first-time setup (after purchase) and password reset; the link comes by email.
	const token = page.url.searchParams.get('token') ?? '';

	let password = $state('');
	let confirm = $state('');
	/** Show the mismatch error only after the user has left the confirm field or tried to submit. */
	let confirmTouched = $state(false);
	const mismatch = $derived(confirmTouched && confirm !== password);
	/** Set on the first submit attempt: unmet password rules turn red from then on. */
	let submitted = $state(false);
	// The account owner is unknown here (token link), so the name/email rule is left to the server.
	const weak = $derived(!isStrongPassword(password));
	let busy = $state(false);
	let done = $state(false);
	let error = $state<unknown>(null);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		confirmTouched = true;
		if (weak || confirm !== password) return;
		busy = true;
		error = null;
		try {
			await api('/auth/set-password', { body: { token, newPassword: password }, auth: false });
			// The server revokes every existing session, including this tab's.
			if (auth.user) forgetSession();
			done = true;
		} catch (err) {
			error = err;
		} finally {
			busy = false;
		}
	}
</script>

<AuthCard title="Atur password" description={done ? undefined : 'Buat password baru untuk akunmu.'}>
	{#if !token}
		<ErrorAlert error="Tautan tidak lengkap. Buka tautan dari email, atau minta tautan baru." />
		<Button href="/forgot-password" class="w-full">Minta tautan baru</Button>
	{:else if done}
		<SuccessAlert title="Password berhasil diatur">Silakan masuk dengan password baru.</SuccessAlert>
		<Button href="/login" class="w-full">Masuk</Button>
	{:else}
		<ErrorAlert {error} />
		<form novalidate onsubmit={submit}>
			<Field.Group>
				<Field.Field data-invalid={(submitted && weak) || undefined}>
					<Field.Label for="password">Password baru</Field.Label>
					<PasswordInput
						id="password"
						bind:value={password}
						autocomplete="new-password"
						invalid={submitted && weak}
						describedby="password-rules"
					/>
					<PasswordRequirements id="password-rules" {password} showErrors={submitted} />
					<Field.Description>Password juga tidak boleh memuat nama atau email kamu.</Field.Description>
				</Field.Field>
				<Field.Field data-invalid={mismatch || undefined}>
					<Field.Label for="confirm">Ulangi password</Field.Label>
					<PasswordInput
						id="confirm"
						bind:value={confirm}
						autocomplete="new-password"
						invalid={mismatch}
						onblur={() => (confirmTouched = confirm !== '')}
					/>
					{#if mismatch}<Field.Error>Password tidak sama.</Field.Error>{/if}
				</Field.Field>
				<Button type="submit" class="w-full" disabled={busy}>
					{#if busy}<Spinner />{/if} Simpan password
				</Button>
			</Field.Group>
		</form>
		<p class="text-muted-foreground text-sm">
			Tautan kedaluwarsa? <Button variant="link" class="h-auto p-0" href="/forgot-password">Minta tautan baru</Button>.
		</p>
	{/if}
</AuthCard>

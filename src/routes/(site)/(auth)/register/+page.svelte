<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import AuthCard from '$lib/components/auth-card.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PasswordInput from '$lib/components/password-input.svelte';
	import PasswordRequirements from '$lib/components/password-requirements.svelte';
	import SuccessAlert from '$lib/components/success-alert.svelte';
	import { api, ApiError } from '$lib/api.js';
	import { login } from '$lib/auth.svelte.js';
	import { homeFor, redirectIfLoggedIn, safeNext } from '$lib/guard.js';
	import { isStrongPassword } from '$lib/password-policy.js';
	import { emailError, nameError } from '$lib/validation.js';

	const next = $derived(safeNext(page.url.searchParams.get('next')));

	let name = $state('');
	let email = $state('');
	let password = $state('');
	let confirm = $state('');
	/** Show the mismatch error only after the user has left the confirm field or tried to submit. */
	let confirmTouched = $state(false);
	/** Set on the first submit attempt: unmet password rules turn red from then on. */
	let submitted = $state(false);
	let busy = $state(false);
	let error = $state<unknown>(null);
	/** Set when registration was accepted but auto-login failed (e.g. the email already had an account). */
	let accepted = $state('');

	const mismatch = $derived(confirmTouched && confirm !== password);
	const weak = $derived(!isStrongPassword(password, { email, name }));
	const nameInvalid = $derived(submitted ? nameError(name) : null);
	const emailInvalid = $derived(submitted ? emailError(email) : null);

	$effect(() => {
		redirectIfLoggedIn(next);
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		confirmTouched = true;
		if (nameError(name) || emailError(email) || weak || confirm !== password) return;
		busy = true;
		error = null;
		try {
			// 202 with the same response whether or not the email exists (no account enumeration)
			const res = await api<{ message: string }>('/auth/register', {
				body: { name: name.trim(), email: email.trim(), password },
				auth: false
			});
			try {
				const me = await login(email.trim(), password);
				await goto(next ?? homeFor(me), { replace: true });
			} catch (err) {
				if (err instanceof ApiError && err.status === 401) accepted = res.message;
				else throw err;
			}
		} catch (err) {
			error = err;
		} finally {
			busy = false;
		}
	}
</script>

<AuthCard title="Daftar akun" description="Buat akun untuk menyimpan progres dan mengakses kelas.">
	{#if accepted}
		<SuccessAlert title="Pendaftaran diterima">{accepted}</SuccessAlert>
		<Button href="/login?email={encodeURIComponent(email)}" class="w-full">Ke halaman masuk</Button>
	{:else}
		<ErrorAlert {error} />
		<form novalidate onsubmit={submit}>
			<Field.Group>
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
				<Field.Field data-invalid={!!emailInvalid || undefined}>
					<Field.Label for="email">Email</Field.Label>
					<Input
						id="email"
						type="email"
						bind:value={email}
						autocomplete="email"
						maxlength={200}
						required
						aria-invalid={!!emailInvalid || undefined}
					/>
					{#if emailInvalid}<Field.Error>{emailInvalid}</Field.Error>{/if}
				</Field.Field>
				<Field.Field data-invalid={(submitted && weak) || undefined}>
					<Field.Label for="password">Password</Field.Label>
					<PasswordInput
						id="password"
						bind:value={password}
						autocomplete="new-password"
						invalid={submitted && weak}
						describedby="password-rules"
					/>
					<PasswordRequirements id="password-rules" {password} owner={{ email, name }} showErrors={submitted} />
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
					{#if busy}<Spinner />{/if} Daftar
				</Button>
			</Field.Group>
		</form>
	{/if}

	{#snippet footer()}
		Sudah punya akun? <Button variant="link" class="h-auto p-0" href="/login">Masuk</Button>
	{/snippet}
</AuthCard>

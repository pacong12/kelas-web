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
	import SuccessAlert from '$lib/components/success-alert.svelte';
	import { ApiError } from '$lib/api.js';
	import { login } from '$lib/auth.svelte.js';
	import { homeFor, redirectIfLoggedIn, safeNext } from '$lib/guard.js';
	import { emailError } from '$lib/validation.js';

	const next = $derived(safeNext(page.url.searchParams.get('next')));
	const passwordChanged = page.url.searchParams.has('changed');

	let email = $state(page.url.searchParams.get('email') ?? '');
	let password = $state('');
	/** Set on the first submit attempt: field errors show from then on. */
	let submitted = $state(false);
	const emailInvalid = $derived(submitted ? emailError(email) : null);
	let busy = $state(false);
	let error = $state<unknown>(null);

	$effect(() => {
		redirectIfLoggedIn(next);
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (emailError(email)) return;
		if (!password) {
			error = 'Masukkan password.';
			return;
		}
		busy = true;
		error = null;
		try {
			const me = await login(email.trim(), password);
			await goto(next ?? homeFor(me), { replace: true });
		} catch (err) {
			if (err instanceof ApiError && err.status === 429 && err.retryAfter) {
				error = `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(err.retryAfter / 60)} menit.`;
			} else {
				error = err;
			}
		} finally {
			busy = false;
		}
	}
</script>

<AuthCard title="Masuk" description="Lanjutkan belajar dari kelas yang sudah kamu beli.">
	{#if passwordChanged}
		<SuccessAlert title="Password diganti. Silakan masuk lagi." />
	{/if}
	<ErrorAlert {error} />
	<form novalidate onsubmit={submit}>
		<Field.Group>
			<Field.Field data-invalid={!!emailInvalid || undefined}>
				<Field.Label for="email">Email</Field.Label>
				<Input id="email" type="email" bind:value={email} autocomplete="email" required aria-invalid={!!emailInvalid || undefined} />
				{#if emailInvalid}<Field.Error>{emailInvalid}</Field.Error>{/if}
			</Field.Field>
			<Field.Field>
				<div class="flex items-center">
					<Field.Label for="password">Password</Field.Label>
					<Button
						variant="link"
						size="sm"
						class="ml-auto h-auto p-0"
						href="/forgot-password{email ? `?email=${encodeURIComponent(email)}` : ''}"
					>
						Lupa password?
					</Button>
				</div>
				<PasswordInput id="password" bind:value={password} />
			</Field.Field>
			<Button type="submit" class="w-full" disabled={busy}>
				{#if busy}<Spinner />{/if} Masuk
			</Button>
		</Field.Group>
	</form>

	{#snippet footer()}
		Belum punya akun?
		<Button variant="link" class="h-auto p-0" href={next ? `/register?next=${encodeURIComponent(next)}` : '/register'}>Daftar</Button>
	{/snippet}
</AuthCard>

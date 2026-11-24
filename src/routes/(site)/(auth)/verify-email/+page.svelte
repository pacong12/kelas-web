<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import AuthCard from '$lib/components/auth-card.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import SuccessAlert from '$lib/components/success-alert.svelte';
	import { api } from '$lib/api.js';
	import { auth, restoreSession } from '$lib/auth.svelte.js';

	const token = page.url.searchParams.get('token') ?? '';

	let status = $state<'verifying' | 'ok' | 'error'>(token ? 'verifying' : 'error');
	let error = $state<unknown>(token ? null : 'Tautan verifikasi tidak lengkap.');

	// The token is single-use, so this runs exactly once on mount.
	$effect(() => {
		if (!token) return;
		(async () => {
			try {
				await api('/auth/verify-email', { body: { token }, auth: false });
				status = 'ok';
				await restoreSession();
				if (auth.user) auth.user.emailVerified = true;
			} catch (err) {
				status = 'error';
				error = err;
			}
		})();
	});
</script>

<AuthCard title="Verifikasi email">
	{#if status === 'verifying'}
		<Empty.Root class="p-0">
			<Empty.Header>
				<Empty.Media><Spinner class="size-6" /></Empty.Media>
				<Empty.Title>Memverifikasi email…</Empty.Title>
			</Empty.Header>
		</Empty.Root>
	{:else if status === 'ok'}
		<SuccessAlert title="Email kamu sudah terverifikasi">Terima kasih!</SuccessAlert>
		<Button href={auth.user ? '/account' : '/login'} class="w-full">{auth.user ? 'Ke akun saya' : 'Masuk'}</Button>
	{:else}
		<ErrorAlert {error} />
		<p class="text-muted-foreground text-sm">
			Tautan berlaku 24 jam dan hanya bisa dipakai sekali. Masuk lalu tekan <em>Kirim ulang</em> pada pengingat di atas halaman
			untuk mendapat tautan baru.
		</p>
		<Button variant="outline" href={auth.user ? '/account' : '/login'} class="w-full">
			{auth.user ? 'Ke akun saya' : 'Masuk'}
		</Button>
	{/if}
</AuthCard>

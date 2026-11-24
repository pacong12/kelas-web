<script lang="ts">
	import { toast } from 'svelte-sonner';
	import MailWarningIcon from '@lucide/svelte/icons/mail-warning';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { api, ApiError } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';

	let sending = $state(false);
	let sent = $state(false);

	async function resend() {
		sending = true;
		try {
			await api('/auth/resend-verification', { body: {} });
			sent = true;
			toast.success(`Email verifikasi dikirim ke ${auth.user?.email}.`);
		} catch (e) {
			// 409 = already verified in another tab/device
			if (e instanceof ApiError && e.status === 409 && auth.user) auth.user.emailVerified = true;
			else toast.error(e instanceof Error ? e.message : 'Gagal mengirim email.');
		} finally {
			sending = false;
		}
	}
</script>

{#if auth.user && !auth.user.emailVerified}
	<!-- "Kirim ulang" is wider than the space Alert reserves for an action (pr-18) -->
	<Alert.Root class="has-data-[slot=alert-action]:pr-32">
		<MailWarningIcon />
		<Alert.Title>Email belum diverifikasi</Alert.Title>
		<Alert.Description>
			Buka tautan yang kami kirim ke <strong>{auth.user.email}</strong>. Setelah terverifikasi, pembelian sebelumnya
			dengan email ini ikut muncul di akunmu.
		</Alert.Description>
		{#if !sent}
			<Alert.Action>
				<Button size="sm" variant="outline" onclick={resend} disabled={sending}>
					{sending ? 'Mengirim…' : 'Kirim ulang'}
				</Button>
			</Alert.Action>
		{/if}
	</Alert.Root>
{/if}

<script lang="ts">
	import { goto } from '$app/navigation';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PasswordInput from '$lib/components/password-input.svelte';
	import PasswordRequirements from '$lib/components/password-requirements.svelte';
	import { api } from '$lib/api.js';
	import { auth, forgetSession } from '$lib/auth.svelte.js';
	import { isStrongPassword } from '$lib/password-policy.js';

	let currentPassword = $state('');
	let newPassword = $state('');
	let confirm = $state('');
	/** Show the mismatch error only after the user has left the confirm field or tried to submit. */
	let confirmTouched = $state(false);
	/** Set on the first submit attempt: unmet password rules turn red from then on. */
	let submitted = $state(false);
	const owner = $derived({ email: auth.user?.email, name: auth.user?.name });
	const weak = $derived(!isStrongPassword(newPassword, owner));
	const mismatch = $derived(confirmTouched && confirm !== newPassword);
	let busy = $state(false);
	let error = $state<unknown>(null);

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		confirmTouched = true;
		if (weak || confirm !== newPassword) return;
		busy = true;
		error = null;
		try {
			await api('/auth/change-password', { body: { currentPassword, newPassword } });
			// Every session (this one included) is revoked → sign in again
			forgetSession();
			await goto('/login?changed=1');
		} catch (err) {
			error = err;
		} finally {
			busy = false;
		}
	}
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>Ganti password</Card.Title>
		<Card.Description>Setelah diganti, kamu akan keluar dari semua perangkat dan perlu masuk lagi.</Card.Description>
	</Card.Header>
	<Card.Content class="flex flex-col gap-4">
		<ErrorAlert {error} />
		<form novalidate id="password-form" onsubmit={submit}>
			<Field.Group>
				<Field.Field>
					<Field.Label for="current">Password sekarang</Field.Label>
					<PasswordInput id="current" bind:value={currentPassword} />
				</Field.Field>
				<Field.Field data-invalid={(submitted && weak) || undefined}>
					<Field.Label for="new">Password baru</Field.Label>
					<PasswordInput
						id="new"
						bind:value={newPassword}
						autocomplete="new-password"
						invalid={submitted && weak}
						describedby="new-password-rules"
					/>
					<PasswordRequirements id="new-password-rules" password={newPassword} {owner} showErrors={submitted} />
				</Field.Field>
				<Field.Field data-invalid={mismatch || undefined}>
					<Field.Label for="confirm-new">Ulangi password baru</Field.Label>
					<PasswordInput
						id="confirm-new"
						bind:value={confirm}
						autocomplete="new-password"
						invalid={mismatch}
						onblur={() => (confirmTouched = confirm !== '')}
					/>
					{#if mismatch}<Field.Error>Password tidak sama.</Field.Error>{/if}
				</Field.Field>
			</Field.Group>
		</form>
	</Card.Content>
	<Card.Footer>
		<Button type="submit" form="password-form" disabled={busy}>
			{#if busy}<Spinner />{/if} Ganti password
		</Button>
	</Card.Footer>
</Card.Root>

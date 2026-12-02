<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import KeyRoundIcon from '@lucide/svelte/icons/key-round';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { toast } from 'svelte-sonner';
	import { page } from '$app/state';
	import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import GrantForm from '$lib/components/admin/grant-form.svelte';
	import OrderStatusBadge from '$lib/components/admin/order-status-badge.svelte';
	import { api } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { date, dateTime, rupiah } from '$lib/format.js';
	import { nameError } from '$lib/validation.js';
	import type { AdminEnrollment, AdminProduct, AdminUser } from '$lib/admin/types.js';

	const id = $derived(page.params.id!);
	const isSelf = $derived(auth.user?.id === id);

	let user = $state<AdminUser | null>(null);
	let error = $state<unknown>(null);
	let products = $state<AdminProduct[]>([]);

	let name = $state('');
	let phone = $state('');
	let role = $state<AdminUser['role']>('USER');
	const ROLE_LABEL: Record<AdminUser['role'], string> = { USER: 'Member', AFFILIATE: 'Afiliasi', SUPERADMIN: 'Admin' };
	let isActive = $state(true);
	function fill(u: AdminUser) {
		user = u;
		name = u.name;
		phone = u.phone ?? '';
		role = u.role;
		isActive = u.isActive;
	}
	function load() {
		return api<AdminUser>(`/admin/users/${id}`).then(fill, (err) => (error = err));
	}
	$effect(() => {
		load();
	});
	api<AdminProduct[]>('/admin/products').then(
		(p) => (products = p),
		() => {}
	);

	// ── profile ──
	let submitted = $state(false);
	let saving = $state(false);
	let saveError = $state<unknown>(null);
	const nameInvalid = $derived(submitted ? nameError(name) : null);
	const phoneInvalid = $derived(submitted && phone.trim() && !/^\+?[0-9]{8,15}$/.test(phone.trim()) ? 'Nomor HP 8–15 angka, boleh diawali +.' : null);

	async function save(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (nameInvalid || phoneInvalid) return;
		saving = true;
		saveError = null;
		try {
			await api(`/admin/users/${id}`, {
				method: 'PATCH',
				body: { name: name.trim(), phone: phone.trim() || null, ...(isSelf ? {} : { role, isActive }) }
			});
			await load();
			toast.success('Pengguna disimpan.');
		} catch (err) {
			saveError = err;
		} finally {
			saving = false;
		}
	}

	// ── account actions ──
	let busy = $state<string | null>(null);
	async function action(key: string, path: string, done: string) {
		busy = key;
		try {
			await api(`/admin/users/${id}/${path}`, { body: {} });
			toast.success(done);
			await load();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal.');
		} finally {
			busy = null;
		}
	}

	// ── access ──
	let grantOpen = $state(false);
	let granting = $state(false);
	async function setEnrollmentStatus(e: AdminEnrollment, status: 'ACTIVE' | 'REVOKED') {
		try {
			await api(`/admin/enrollments/${e.id}`, { method: 'PATCH', body: { status } });
			e.status = status;
			toast.success(status === 'ACTIVE' ? 'Akses dipulihkan.' : 'Akses dicabut.');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan.');
		}
	}
	const ENROLLMENT: Record<string, string> = { ACTIVE: 'Aktif', REVOKED: 'Dicabut', EXPIRED: 'Berakhir' };

	// ── personal data deletion (UU PDP): typed confirmation ──
	let confirmEmail = $state('');
</script>

<svelte:head><title>{user?.name ?? 'Pengguna'} · Admin · framix</title></svelte:head>

<div>
	<Button variant="ghost" size="sm" href="/admin/users" class="-ml-2"><ArrowLeftIcon /> Pengguna</Button>
</div>

{#if error && !user}
	<ErrorAlert {error} />
{:else if !user}
	<Skeleton class="h-10 w-72" />
	<Skeleton class="h-96 w-full" />
{:else}
	<div class="flex flex-col gap-1">
		<div class="flex flex-wrap items-center gap-2">
			<h1 class="text-2xl font-semibold tracking-tight">{user.name}</h1>
			<Badge variant={user.role === 'SUPERADMIN' ? 'default' : 'secondary'}>{ROLE_LABEL[user.role]}</Badge>
			{#if !user.isActive}<Badge variant="destructive">Diblokir</Badge>{/if}
		</div>
		<p class="text-muted-foreground text-sm">
			{user.email} · terdaftar {date(user.createdAt)} · login terakhir {user.lastLoginAt ? dateTime(user.lastLoginAt) : 'belum pernah'}
		</p>
	</div>

	<div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
		<div class="flex min-w-0 flex-col gap-6">
			<Card.Root>
				<Card.Header>
					<Card.Title>Akses kelas</Card.Title>
					<Card.Action class="flex gap-1">
						<Button size="sm" variant="ghost" href="/admin/enrollments?user={user.id}">Lihat semua</Button>
						<Button size="sm" variant="outline" onclick={() => (grantOpen = true)}><PlusIcon /> Beri akses</Button>
					</Card.Action>
				</Card.Header>
				<Card.Content>
					{#if user.enrollments.length === 0}
						<p class="text-muted-foreground text-sm">Belum punya akses kelas.</p>
					{:else}
						<Table.Root>
							<Table.Body>
								{#each user.enrollments as e (e.id)}
									<Table.Row>
										<Table.Cell class="whitespace-normal">
											<div class="font-medium">{e.product.title}</div>
											<div class="text-muted-foreground text-xs">
												Paket {e.planCode} · {e.orderId ? 'dari pembelian' : 'diberikan admin'} · {date(e.grantedAt)}{#if e.expiresAt}&nbsp;· sampai {date(e.expiresAt)}{/if}
											</div>
										</Table.Cell>
										<Table.Cell>
											<Badge variant={e.status === 'ACTIVE' ? 'default' : 'secondary'}>{ENROLLMENT[e.status] ?? e.status}</Badge>
										</Table.Cell>
										<Table.Cell class="text-right">
											{#if e.status === 'ACTIVE'}
												<Button size="sm" variant="ghost" onclick={() => setEnrollmentStatus(e, 'REVOKED')}>Cabut</Button>
											{:else}
												<Button size="sm" variant="ghost" onclick={() => setEnrollmentStatus(e, 'ACTIVE')}>Pulihkan</Button>
											{/if}
										</Table.Cell>
									</Table.Row>
								{/each}
							</Table.Body>
						</Table.Root>
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header><Card.Title>Order</Card.Title></Card.Header>
				<Card.Content>
					{#if user.orders.length === 0}
						<p class="text-muted-foreground text-sm">Belum ada order.</p>
					{:else}
						<Table.Root>
							<Table.Body>
								{#each user.orders as o (o.id)}
									<Table.Row>
										<Table.Cell>
											<a href="/admin/orders/{o.id}" class="font-medium hover:underline">{o.orderNo}</a>
											<div class="text-muted-foreground text-xs">{dateTime(o.createdAt)}</div>
										</Table.Cell>
										<Table.Cell><OrderStatusBadge status={o.status} /></Table.Cell>
										<Table.Cell class="text-right tabular-nums">{rupiah(o.total)}</Table.Cell>
									</Table.Row>
								{/each}
							</Table.Body>
						</Table.Root>
					{/if}
				</Card.Content>
			</Card.Root>
		</div>

		<div class="flex flex-col gap-6">
			<Card.Root>
				<Card.Header><Card.Title>Profil</Card.Title></Card.Header>
				<Card.Content>
					<form id="user-edit" novalidate onsubmit={save}>
						<Field.Group>
							<ErrorAlert error={saveError} />
							<Field.Field data-invalid={!!nameInvalid || undefined}>
								<Field.Label for="ue-name">Nama</Field.Label>
								<Input id="ue-name" bind:value={name} maxlength={120} aria-invalid={!!nameInvalid || undefined} />
								{#if nameInvalid}<Field.Error>{nameInvalid}</Field.Error>{/if}
							</Field.Field>
							<Field.Field data-invalid={!!phoneInvalid || undefined}>
								<Field.Label for="ue-phone">Nomor HP</Field.Label>
								<Input id="ue-phone" type="tel" bind:value={phone} aria-invalid={!!phoneInvalid || undefined} />
								{#if phoneInvalid}<Field.Error>{phoneInvalid}</Field.Error>{/if}
							</Field.Field>
							<Field.Field>
								<Field.Label for="ue-role">Peran</Field.Label>
								<Select.Root type="single" bind:value={role} disabled={isSelf}>
									<Select.Trigger id="ue-role" class="w-full">{ROLE_LABEL[role]}</Select.Trigger>
									<Select.Content>
										<Select.Item value="USER" label="Member" />
										<Select.Item value="AFFILIATE" label="Afiliasi" />
										<Select.Item value="SUPERADMIN" label="Admin" />
									</Select.Content>
								</Select.Root>
								{#if isSelf}<Field.Description>Peran dan status akunmu sendiri tidak bisa diubah di sini.</Field.Description>{/if}
							</Field.Field>
							<Field.Field orientation="horizontal">
								<Field.Content>
									<Field.Label for="ue-active">Aktif</Field.Label>
									<Field.Description>Akun yang diblokir tidak bisa masuk.</Field.Description>
								</Field.Content>
								<Switch id="ue-active" bind:checked={isActive} disabled={isSelf} />
							</Field.Field>
						</Field.Group>
					</form>
				</Card.Content>
				<Card.Footer>
					<Button type="submit" form="user-edit" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
				</Card.Footer>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>Keamanan</Card.Title>
					<Card.Description>{user.activeSessions} sesi login aktif.</Card.Description>
				</Card.Header>
				<Card.Content class="flex flex-col gap-2">
					<Button variant="outline" disabled={!!busy} onclick={() => action('reset', 'password-reset', 'Tautan atur password dikirim ke email pengguna.')}>
						{#if busy === 'reset'}<Spinner />{:else}<KeyRoundIcon />{/if} Kirim tautan atur password
					</Button>
					<Button
						variant="outline"
						disabled={!!busy || user.activeSessions === 0}
						onclick={() => action('revoke', 'revoke-sessions', 'Semua sesi dicabut. Pengguna harus masuk lagi.')}
					>
						{#if busy === 'revoke'}<Spinner />{:else}<LogOutIcon />{/if} Keluarkan dari semua perangkat
					</Button>
				</Card.Content>
			</Card.Root>

			{#if !isSelf}
				<Card.Root class="ring-destructive/30">
					<Card.Header>
						<Card.Title>Hapus data pribadi</Card.Title>
						<Card.Description>
							Atas permintaan pengguna (UU PDP). Email, nama, HP, sesi, progres, dan akses dihapus; catatan transaksi tetap ada tanpa
							identitas. Tidak bisa dibatalkan.
						</Card.Description>
					</Card.Header>
					<Card.Footer>
						<AlertDialog.Root onOpenChange={(o) => o && (confirmEmail = '')}>
							<AlertDialog.Trigger>
								{#snippet child({ props })}<Button {...props} variant="destructive" disabled={!!busy}>Hapus data pribadi</Button>{/snippet}
							</AlertDialog.Trigger>
							<AlertDialog.Content>
								<AlertDialog.Header>
									<AlertDialog.Title>Hapus data pribadi {user.name}?</AlertDialog.Title>
									<AlertDialog.Description>Ketik email pengguna untuk konfirmasi: <strong>{user.email}</strong></AlertDialog.Description>
								</AlertDialog.Header>
								<Input bind:value={confirmEmail} aria-label="Ketik email untuk konfirmasi" />
								<AlertDialog.Footer>
									<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
									<AlertDialog.Action
										disabled={confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()}
										onclick={() => action('anonymize', 'anonymize', 'Data pribadi dihapus.')}
									>
										Hapus data
									</AlertDialog.Action>
								</AlertDialog.Footer>
							</AlertDialog.Content>
						</AlertDialog.Root>
					</Card.Footer>
				</Card.Root>
			{/if}
		</div>
	</div>

	<Dialog.Root bind:open={grantOpen}>
		<Dialog.Content class="sm:max-w-lg">
			<Dialog.Header>
				<Dialog.Title>Beri akses kelas</Dialog.Title>
				<Dialog.Description>Tanpa pembelian, mis. hadiah atau penggantian.</Dialog.Description>
			</Dialog.Header>
			{#if grantOpen}
				<GrantForm
					userId={user.id}
					{products}
					formId="grant-form"
					bind:saving={granting}
					onsaved={async () => {
						grantOpen = false;
						toast.success('Akses diberikan.');
						await load();
					}}
				/>
			{/if}
			<Dialog.Footer>
				<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
				<Button type="submit" form="grant-form" disabled={granting}>{#if granting}<Spinner />{/if} Beri akses</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
{/if}

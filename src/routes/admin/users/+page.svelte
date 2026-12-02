<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import UserPlusIcon from '@lucide/svelte/icons/user-plus';
	import UsersIcon from '@lucide/svelte/icons/users';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Checkbox } from '$lib/components/ui/checkbox/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import Pager from '$lib/components/admin/pager.svelte';
	import { api } from '$lib/api.js';
	import { dateTime } from '$lib/format.js';
	import { emailError, nameError } from '$lib/validation.js';
	import type { AdminUserRow, Paged } from '$lib/admin/types.js';

	/** Accounts, filtered through the URL (?q=&role=&active=&page=). */
	const ALL = 'all';
	const params = $derived(page.url.searchParams);
	const role = $derived(params.get('role') ?? '');
	const active = $derived(params.get('active') ?? '');
	const pageNo = $derived(Math.max(1, Number(params.get('page')) || 1));

	function setParams(changes: Record<string, string>, keepPage = false) {
		const url = new URL(page.url.href);
		for (const [k, v] of Object.entries(changes)) {
			if (v) url.searchParams.set(k, v);
			else url.searchParams.delete(k);
		}
		if (!keepPage) url.searchParams.delete('page');
		goto(url, { replace: true, reset: false });
	}

	let query = $state(page.url.searchParams.get('q') ?? '');
	let timer: ReturnType<typeof setTimeout> | undefined;
	function onSearch() {
		clearTimeout(timer);
		timer = setTimeout(() => setParams({ q: query.trim() }), 350);
	}

	let data = $state<Paged<AdminUserRow> | null>(null);
	let error = $state<unknown>(null);
	function load() {
		const qs = new URLSearchParams({ page: String(pageNo), pageSize: '20' });
		if (params.get('q')) qs.set('search', params.get('q')!);
		if (role) qs.set('role', role);
		if (active) qs.set('isActive', active);
		error = null;
		api<Paged<AdminUserRow>>(`/admin/users?${qs}`).then(
			(d) => (data = d),
			(err) => (error = err)
		);
	}
	$effect(load);

	// ── new account (gets a set-password email) ──
	let createOpen = $state(false);
	let name = $state('');
	let email = $state('');
	let phone = $state('');
	let newRole = $state<'USER' | 'AFFILIATE' | 'SUPERADMIN'>('USER');
	let sendEmail = $state(true);
	let submitted = $state(false);
	let creating = $state(false);
	let createError = $state<unknown>(null);
	const nameInvalid = $derived(submitted ? nameError(name) : null);
	const emailInvalid = $derived(submitted ? emailError(email) : null);
	const phoneInvalid = $derived(submitted && phone.trim() && !/^\+?[0-9]{8,15}$/.test(phone.trim()) ? 'Nomor HP 8–15 angka, boleh diawali +.' : null);

	function openCreate() {
		name = email = phone = '';
		newRole = 'USER';
		sendEmail = true;
		submitted = false;
		createError = null;
		createOpen = true;
	}
	async function create(e: SubmitEvent) {
		e.preventDefault();
		submitted = true;
		if (nameInvalid || emailInvalid || phoneInvalid) return;
		creating = true;
		createError = null;
		try {
			const u = await api<AdminUserRow>('/admin/users', {
				body: { name: name.trim(), email: email.trim(), ...(phone.trim() ? { phone: phone.trim() } : {}), role: newRole, sendSetupEmail: sendEmail }
			});
			createOpen = false;
			toast.success(sendEmail ? 'Akun dibuat. Tautan atur password dikirim ke email.' : 'Akun dibuat.');
			goto(`/admin/users/${u.id}`);
		} catch (err) {
			createError = err;
		} finally {
			creating = false;
		}
	}
</script>

<PageHeader title="Pengguna" description="Akun pembeli, member, dan admin.">
	{#snippet actions()}<Button onclick={openCreate}><UserPlusIcon /> Pengguna</Button>{/snippet}
</PageHeader>

<div class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
	<InputGroup.Root class="md:w-72">
		<InputGroup.Input placeholder="Nama atau email" bind:value={query} oninput={onSearch} aria-label="Cari pengguna" />
		<InputGroup.Addon><SearchIcon /></InputGroup.Addon>
	</InputGroup.Root>
	<Select.Root type="single" value={role || ALL} onValueChange={(v) => setParams({ role: v === ALL ? '' : v })}>
		<Select.Trigger class="md:w-44" aria-label="Peran">{role === 'SUPERADMIN' ? 'Admin' : role === 'AFFILIATE' ? 'Affiliate' : role === 'USER' ? 'Member' : 'Semua peran'}</Select.Trigger>
		<Select.Content>
			<Select.Item value={ALL} label="Semua peran" />
			<Select.Item value="USER" label="Member" />
			<Select.Item value="AFFILIATE" label="Affiliate" />
			<Select.Item value="SUPERADMIN" label="Admin" />
		</Select.Content>
	</Select.Root>
	<Select.Root type="single" value={active || ALL} onValueChange={(v) => setParams({ active: v === ALL ? '' : v })}>
		<Select.Trigger class="md:w-44" aria-label="Status">{active === 'true' ? 'Aktif' : active === 'false' ? 'Diblokir' : 'Semua status'}</Select.Trigger>
		<Select.Content>
			<Select.Item value={ALL} label="Semua status" />
			<Select.Item value="true" label="Aktif" />
			<Select.Item value="false" label="Diblokir" />
		</Select.Content>
	</Select.Root>
</div>

{#if error}
	<ErrorAlert {error} />
{:else if !data}
	<Skeleton class="h-96 w-full" />
{:else if data.items.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><UsersIcon /></Empty.Media>
			<Empty.Title>Tidak ada pengguna yang cocok</Empty.Title>
		</Empty.Header>
	</Empty.Root>
{:else}
	<p class="text-muted-foreground -mt-2 text-sm">{data.total} pengguna</p>
	<Card.Root class="py-0">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>Pengguna</Table.Head>
					<Table.Head>Peran</Table.Head>
					<Table.Head class="text-right">Akses</Table.Head>
					<Table.Head class="text-right">Order</Table.Head>
					<Table.Head>Login terakhir</Table.Head>
					<Table.Head>Terdaftar</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data.items as u (u.id)}
					<Table.Row class="cursor-pointer" onclick={() => goto(`/admin/users/${u.id}`)}>
						<Table.Cell>
							<a href="/admin/users/{u.id}" class="font-medium hover:underline">{u.name}</a>
							<div class="text-muted-foreground text-xs">{u.email}</div>
						</Table.Cell>
						<Table.Cell>
							<div class="flex gap-1">
				<Badge variant={u.role === 'SUPERADMIN' ? 'default' : 'secondary'}>{u.role === 'SUPERADMIN' ? 'Admin' : u.role === 'AFFILIATE' ? 'Affiliate' : 'Member'}</Badge>
								{#if !u.isActive}<Badge variant="destructive">Diblokir</Badge>{/if}
							</div>
						</Table.Cell>
						<Table.Cell class="text-right tabular-nums">{u._count.enrollments}</Table.Cell>
						<Table.Cell class="text-right tabular-nums">{u._count.orders}</Table.Cell>
						<Table.Cell class="text-muted-foreground text-xs">{u.lastLoginAt ? dateTime(u.lastLoginAt) : 'Belum pernah'}</Table.Cell>
						<Table.Cell class="text-muted-foreground text-xs">{dateTime(u.createdAt)}</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Root>
	<Pager page={data.page} totalPages={data.totalPages} onPage={(p) => setParams({ page: p > 1 ? String(p) : '' }, true)} />
{/if}

<Dialog.Root bind:open={createOpen}>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>Pengguna baru</Dialog.Title>
			<Dialog.Description>Untuk memberi akses kelas tanpa pembelian, buat akunnya di sini lalu beri akses di halaman pengguna.</Dialog.Description>
		</Dialog.Header>
		<form id="user-form" novalidate onsubmit={create}>
			<Field.Group>
				<ErrorAlert error={createError} />
				<Field.Field data-invalid={!!nameInvalid || undefined}>
					<Field.Label for="u-name">Nama</Field.Label>
					<Input id="u-name" bind:value={name} maxlength={120} aria-invalid={!!nameInvalid || undefined} />
					{#if nameInvalid}<Field.Error>{nameInvalid}</Field.Error>{/if}
				</Field.Field>
				<Field.Field data-invalid={!!emailInvalid || undefined}>
					<Field.Label for="u-email">Email</Field.Label>
					<Input id="u-email" type="email" bind:value={email} aria-invalid={!!emailInvalid || undefined} />
					{#if emailInvalid}<Field.Error>{emailInvalid}</Field.Error>{/if}
				</Field.Field>
				<div class="grid gap-4 sm:grid-cols-2">
					<Field.Field data-invalid={!!phoneInvalid || undefined}>
						<Field.Label for="u-phone">Nomor HP</Field.Label>
						<Input id="u-phone" type="tel" bind:value={phone} placeholder="Opsional" aria-invalid={!!phoneInvalid || undefined} />
						{#if phoneInvalid}<Field.Error>{phoneInvalid}</Field.Error>{/if}
					</Field.Field>
					<Field.Field>
						<Field.Label for="u-role">Peran</Field.Label>
						<Select.Root type="single" bind:value={newRole}>
						<Select.Trigger id="u-role">{newRole === 'SUPERADMIN' ? 'Admin' : newRole === 'AFFILIATE' ? 'Affiliate' : 'Member'}</Select.Trigger>
							<Select.Content>
								<Select.Item value="USER" label="Member" />
							<Select.Item value="AFFILIATE" label="Affiliate" />
								<Select.Item value="SUPERADMIN" label="Admin" />
							</Select.Content>
						</Select.Root>
					</Field.Field>
				</div>
				<Field.Field orientation="horizontal">
					<Checkbox id="u-send" bind:checked={sendEmail} />
					<Field.Label for="u-send" class="font-normal">Kirim email berisi tautan atur password</Field.Label>
				</Field.Field>
			</Field.Group>
		</form>
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="user-form" disabled={creating}>{#if creating}<Spinner />{/if} Buat akun</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<script lang="ts">
	import KeyRoundIcon from '@lucide/svelte/icons/key-round';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import GrantForm from '$lib/components/admin/grant-form.svelte';
	import Pager from '$lib/components/admin/pager.svelte';
	import { api } from '$lib/api.js';
	import { date } from '$lib/format.js';
	import type { AdminEnrollment, AdminProduct, AdminUserRow, Paged } from '$lib/admin/types.js';

	/** Who can open which class. Filters live in the URL (?product=&status=&user=&page=). */
	type Row = AdminEnrollment & { user: { email: string; name: string } };
	const ALL = 'all';
	const STATUS: Record<string, { label: string; variant: BadgeVariant }> = {
		ACTIVE: { label: 'Aktif', variant: 'default' },
		EXPIRED: { label: 'Berakhir', variant: 'secondary' },
		REVOKED: { label: 'Dicabut', variant: 'destructive' }
	};

	const params = $derived(page.url.searchParams);
	const product = $derived(params.get('product') ?? '');
	const status = $derived(params.get('status') ?? '');
	const userId = $derived(params.get('user') ?? '');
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

	let products = $state<AdminProduct[]>([]);
	api<AdminProduct[]>('/admin/products').then(
		(p) => (products = p),
		() => {}
	);

	let data = $state<Paged<Row> | null>(null);
	let error = $state<unknown>(null);
	function load() {
		const qs = new URLSearchParams({ page: String(pageNo), pageSize: '20' });
		if (product) qs.set('productId', product);
		if (status) qs.set('status', status);
		if (userId) qs.set('userId', userId);
		error = null;
		api<Paged<Row>>(`/admin/enrollments?${qs}`).then(
			(d) => (data = d),
			(err) => (error = err)
		);
	}
	$effect(load);

	// ── edit plan / expiry / status ──
	let editing = $state<Row | null>(null);
	let planCode = $state('');
	let expiresAt = $state('');
	let editStatus = $state('ACTIVE');
	let saving = $state(false);
	let editError = $state<unknown>(null);
	const editPlans = $derived(
		[...(products.find((p) => p.id === editing?.productId)?.plans ?? [])].sort((a, b) => a.tier - b.tier)
	);
	const toLocal = (iso: string | null) => {
		if (!iso) return '';
		const d = new Date(iso);
		return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
	};
	function openEdit(e: Row) {
		editing = e;
		planCode = e.planCode;
		expiresAt = toLocal(e.expiresAt);
		editStatus = e.status;
		editError = null;
	}
	async function saveEdit(ev: SubmitEvent) {
		ev.preventDefault();
		if (!editing) return;
		saving = true;
		editError = null;
		try {
			await api(`/admin/enrollments/${editing.id}`, {
				method: 'PATCH',
				body: { planCode, status: editStatus, expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null }
			});
			editing = null;
			toast.success('Akses disimpan.');
			load();
		} catch (err) {
			editError = err;
		} finally {
			saving = false;
		}
	}

	// ── grant: find the account first, then the class & plan ──
	let grantOpen = $state(false);
	let grantUser = $state<AdminUserRow | null>(null);
	let userQuery = $state('');
	let userResults = $state<AdminUserRow[] | null>(null);
	let granting = $state(false);
	let searchTimer: ReturnType<typeof setTimeout> | undefined;
	function searchUsers() {
		clearTimeout(searchTimer);
		const q = userQuery.trim();
		if (q.length < 2) {
			userResults = null;
			return;
		}
		searchTimer = setTimeout(() => {
			api<Paged<AdminUserRow>>(`/admin/users?pageSize=8&search=${encodeURIComponent(q)}`).then(
				(r) => (userResults = r.items),
				() => (userResults = [])
			);
		}, 300);
	}
	function openGrant() {
		grantUser = null;
		userQuery = '';
		userResults = null;
		grantOpen = true;
	}
</script>

<PageHeader title="Enrollment" description="Siapa yang bisa membuka kelas apa, dari pembelian atau diberikan admin.">
	{#snippet actions()}<Button onclick={openGrant}><PlusIcon /> Beri akses</Button>{/snippet}
</PageHeader>

<div class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
	<Select.Root type="single" value={product || ALL} onValueChange={(v) => setParams({ product: v === ALL ? '' : v })}>
		<Select.Trigger class="md:w-72" aria-label="Kelas">
			<span class="truncate">{products.find((p) => p.id === product)?.title ?? 'Semua kelas'}</span>
		</Select.Trigger>
		<Select.Content>
			<Select.Item value={ALL} label="Semua kelas" />
			{#each products as p (p.id)}<Select.Item value={p.id} label={p.title} />{/each}
		</Select.Content>
	</Select.Root>
	<Select.Root type="single" value={status || ALL} onValueChange={(v) => setParams({ status: v === ALL ? '' : v })}>
		<Select.Trigger class="md:w-44" aria-label="Status">{STATUS[status]?.label ?? 'Semua status'}</Select.Trigger>
		<Select.Content>
			<Select.Item value={ALL} label="Semua status" />
			{#each Object.entries(STATUS) as [v, s] (v)}<Select.Item value={v} label={s.label} />{/each}
		</Select.Content>
	</Select.Root>
	{#if userId}
		<Button variant="outline" onclick={() => setParams({ user: '' })}>Satu pengguna · hapus filter</Button>
	{/if}
</div>

{#if error}
	<ErrorAlert {error} />
{:else if !data}
	<Skeleton class="h-96 w-full" />
{:else if data.items.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><KeyRoundIcon /></Empty.Media>
			<Empty.Title>Tidak ada akses yang cocok</Empty.Title>
		</Empty.Header>
	</Empty.Root>
{:else}
	<p class="text-muted-foreground -mt-2 text-sm">{data.total} akses</p>
	<Card.Root class="py-0">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>Pengguna</Table.Head>
					<Table.Head>Kelas</Table.Head>
					<Table.Head>Sumber</Table.Head>
					<Table.Head>Berlaku</Table.Head>
					<Table.Head>Status</Table.Head>
					<Table.Head></Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data.items as e (e.id)}
					<Table.Row>
						<Table.Cell>
							<a href="/admin/users/{e.userId}" class="font-medium hover:underline">{e.user.name}</a>
							<div class="text-muted-foreground text-xs">{e.user.email}</div>
						</Table.Cell>
						<Table.Cell>
							<div class="max-w-64 truncate">{e.product.title}</div>
							<div class="text-muted-foreground text-xs">Paket {e.planCode} · tier {e.tier}</div>
						</Table.Cell>
						<Table.Cell>
							{#if e.orderId}
								<a href="/admin/orders/{e.orderId}" class="hover:underline">Pembelian</a>
							{:else}
								<span class="text-muted-foreground">Diberikan admin</span>
							{/if}
						</Table.Cell>
						<Table.Cell class="text-xs">
							{date(e.grantedAt)}<span class="text-muted-foreground"> – {e.expiresAt ? date(e.expiresAt) : 'selamanya'}</span>
						</Table.Cell>
						<Table.Cell><Badge variant={STATUS[e.status]?.variant ?? 'outline'}>{STATUS[e.status]?.label ?? e.status}</Badge></Table.Cell>
						<Table.Cell class="text-right"><Button size="sm" variant="ghost" onclick={() => openEdit(e)}>Ubah</Button></Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Root>
	<Pager page={data.page} totalPages={data.totalPages} onPage={(p) => setParams({ page: p > 1 ? String(p) : '' }, true)} />
{/if}

<Dialog.Root open={!!editing} onOpenChange={(o) => !o && (editing = null)}>
	<Dialog.Content class="sm:max-w-md">
		{#if editing}
			<Dialog.Header>
				<Dialog.Title>Ubah akses</Dialog.Title>
				<Dialog.Description>{editing.user.name} · {editing.product.title}</Dialog.Description>
			</Dialog.Header>
			<form id="enrollment-form" novalidate onsubmit={saveEdit}>
				<Field.Group>
					<ErrorAlert error={editError} />
					<Field.Field>
						<Field.Label for="en-plan">Paket</Field.Label>
						<Select.Root type="single" bind:value={planCode}>
							<Select.Trigger id="en-plan" class="w-full">{editPlans.find((p) => p.code === planCode)?.name ?? planCode}</Select.Trigger>
							<Select.Content>
								{#each editPlans as p (p.id)}<Select.Item value={p.code} label="{p.name} · tier {p.tier}" />{/each}
							</Select.Content>
						</Select.Root>
					</Field.Field>
					<Field.Field>
						<Field.Label for="en-status">Status</Field.Label>
						<Select.Root type="single" bind:value={editStatus}>
							<Select.Trigger id="en-status" class="w-full">{STATUS[editStatus]?.label ?? editStatus}</Select.Trigger>
							<Select.Content>
								<Select.Item value="ACTIVE" label="Aktif" />
								<Select.Item value="REVOKED" label="Dicabut" />
							</Select.Content>
						</Select.Root>
					</Field.Field>
					<Field.Field>
						<Field.Label for="en-exp">Berlaku sampai</Field.Label>
						<Input id="en-exp" type="datetime-local" bind:value={expiresAt} />
						<Field.Description>Kosongkan untuk akses selamanya.</Field.Description>
					</Field.Field>
				</Field.Group>
			</form>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (editing = null)}>Batal</Button>
				<Button type="submit" form="enrollment-form" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={grantOpen}>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>Beri akses kelas</Dialog.Title>
			<Dialog.Description>{grantUser ? `Untuk ${grantUser.name} (${grantUser.email})` : 'Cari akun penerima dulu.'}</Dialog.Description>
		</Dialog.Header>
		{#if !grantUser}
			<InputGroup.Root>
				<InputGroup.Input placeholder="Nama atau email" bind:value={userQuery} oninput={searchUsers} aria-label="Cari akun" />
				<InputGroup.Addon><SearchIcon /></InputGroup.Addon>
			</InputGroup.Root>
			{#if userResults?.length === 0}
				<p class="text-muted-foreground text-sm">Tidak ketemu. Buat akunnya dulu di halaman Pengguna.</p>
			{:else if userResults}
				<Item.Group class="gap-2">
					{#each userResults as u (u.id)}
						<Item.Root variant="outline" size="sm">
							<Item.Content class="min-w-0">
								<Item.Title class="truncate">{u.name}</Item.Title>
								<Item.Description class="truncate text-xs">{u.email}</Item.Description>
							</Item.Content>
							<Item.Actions><Button size="sm" variant="outline" onclick={() => (grantUser = u)}>Pilih</Button></Item.Actions>
						</Item.Root>
					{/each}
				</Item.Group>
			{/if}
		{:else}
			<GrantForm
				userId={grantUser.id}
				{products}
				formId="grant-form"
				bind:saving={granting}
				onsaved={() => {
					grantOpen = false;
					toast.success('Akses diberikan.');
					load();
				}}
			/>
		{/if}
		<Dialog.Footer>
			{#if grantUser}<Button variant="ghost" onclick={() => (grantUser = null)}>Ganti akun</Button>{/if}
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			{#if grantUser}
				<Button type="submit" form="grant-form" disabled={granting}>{#if granting}<Spinner />{/if} Beri akses</Button>
			{/if}
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

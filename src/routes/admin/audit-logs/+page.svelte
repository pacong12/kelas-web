<script lang="ts">
	import ScrollTextIcon from '@lucide/svelte/icons/scroll-text';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Collapsible from '$lib/components/ui/collapsible/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import Pager from '$lib/components/admin/pager.svelte';
	import { api } from '$lib/api.js';
	import { dateTime } from '$lib/format.js';
	import type { AdminAuditLog, Paged } from '$lib/admin/types.js';

	/** Changes by admins and the system (payments, refunds…), newest first. Filters in the URL (?area=&actor=&page=). */
	const AREAS = [
		{ value: 'order.', label: 'Order & pembayaran' },
		{ value: 'user.', label: 'Pengguna' },
		{ value: 'enrollment.', label: 'Akses kelas' },
		{ value: 'product.', label: 'Kelas' },
		{ value: 'plan.', label: 'Paket' },
		{ value: 'module.', label: 'Modul' },
		{ value: 'lesson.', label: 'Pelajaran' },
		{ value: 'media.', label: 'Media' },
		{ value: 'coupon.', label: 'Kupon' },
		{ value: 'bundle.', label: 'Bundel promo' },
		{ value: 'other-product.', label: 'Produk lain' },
		{ value: 'prompt', label: 'Prompt' },
		{ value: 'style', label: 'Gaya' },
		{ value: 'glossary.', label: 'Kamus' },
		{ value: 'download', label: 'Unduhan' },
		{ value: 'checklist.', label: 'Checklist' }
	];
	const VERBS: Record<string, string> = {
		create: 'dibuat',
		update: 'diubah',
		delete: 'dihapus',
		reorder: 'diurutkan',
		grant: 'diberikan',
		refund: 'direfund',
		reconcile: 'dicek ke DOKU',
		paid: 'lunas',
		anonymize: 'data pribadi dihapus',
		upload: 'diunggah'
	};
	/** "enrollment.grant" → "Akses kelas · diberikan" (unknown parts stay as they are) */
	function describe(action: string) {
		const [noun, ...rest] = action.split('.');
		const area = AREAS.find((a) => action.startsWith(a.value))?.label ?? noun;
		const verb = rest.join('.');
		return `${area} · ${VERBS[verb] ?? verb.replace(/[._-]/g, ' ')}`;
	}
	/** Where the changed record can be opened */
	function targetHref(l: AdminAuditLog) {
		switch (l.targetType) {
			case 'Order':
				return `/admin/orders/${l.targetId}`;
			case 'User':
				return `/admin/users/${l.targetId}`;
			case 'Product':
				return /^[0-9a-f-]{36}$/.test(l.targetId) ? `/admin/products/${l.targetId}` : null;
			default:
				return null;
		}
	}

	const ALL = 'all';
	const params = $derived(page.url.searchParams);
	const area = $derived(params.get('area') ?? '');
	const actor = $derived(params.get('actor') ?? '');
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

	let data = $state<Paged<AdminAuditLog> | null>(null);
	let error = $state<unknown>(null);
	$effect(() => {
		const qs = new URLSearchParams({ page: String(pageNo), pageSize: '30' });
		if (area) qs.set('action', area);
		if (actor) qs.set('actorId', actor);
		error = null;
		api<Paged<AdminAuditLog>>(`/admin/audit-logs?${qs}`).then(
			(d) => (data = d),
			(err) => (error = err)
		);
	});
</script>

<PageHeader title="Log audit" description="Riwayat perubahan oleh admin dan sistem, terbaru di atas." />

<div class="flex flex-col gap-3 md:flex-row md:items-center">
	<Select.Root type="single" value={area || ALL} onValueChange={(v) => setParams({ area: v === ALL ? '' : v })}>
		<Select.Trigger class="md:w-64" aria-label="Jenis perubahan">{AREAS.find((a) => a.value === area)?.label ?? 'Semua perubahan'}</Select.Trigger>
		<Select.Content>
			<Select.Item value={ALL} label="Semua perubahan" />
			{#each AREAS as a (a.value)}<Select.Item value={a.value} label={a.label} />{/each}
		</Select.Content>
	</Select.Root>
	{#if actor}
		<Button variant="outline" onclick={() => setParams({ actor: '' })}>Satu pelaku · hapus filter</Button>
	{/if}
</div>

{#if error}
	<ErrorAlert {error} />
{:else if !data}
	<Skeleton class="h-96 w-full" />
{:else if data.items.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><ScrollTextIcon /></Empty.Media>
			<Empty.Title>Tidak ada catatan yang cocok</Empty.Title>
		</Empty.Header>
	</Empty.Root>
{:else}
	<p class="text-muted-foreground -mt-2 text-sm">{data.total.toLocaleString('id-ID')} catatan</p>
	<Card.Root class="py-0">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head>Waktu</Table.Head>
					<Table.Head>Pelaku</Table.Head>
					<Table.Head>Perubahan</Table.Head>
					<Table.Head>Data</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data.items as l (l.id)}
					{@const href = targetHref(l)}
					<Table.Row class="align-top">
						<Table.Cell class="text-muted-foreground text-xs whitespace-nowrap">{dateTime(l.createdAt)}</Table.Cell>
						<Table.Cell>
							{#if l.actor && l.actorId}
								<button type="button" class="text-left hover:underline" onclick={() => setParams({ actor: l.actorId! })} title="Tampilkan hanya pelaku ini">
									{l.actor.name}
								</button>
								<div class="text-muted-foreground text-xs">{l.actor.email}</div>
							{:else}
								<Badge variant="secondary">Sistem</Badge>
							{/if}
						</Table.Cell>
						<Table.Cell class="whitespace-normal">
							<div class="font-medium">{describe(l.action)}</div>
							<div class="text-muted-foreground font-mono text-xs">{l.action}</div>
						</Table.Cell>
						<Table.Cell class="whitespace-normal">
							{#if href}
								<a {href} class="hover:underline">{l.targetType}</a>
							{:else}
								<span>{l.targetType}</span>
							{/if}
							<div class="text-muted-foreground max-w-48 truncate font-mono text-xs" title={l.targetId}>{l.targetId}</div>
							{#if l.meta && Object.keys(l.meta).length}
								<Collapsible.Root>
									<Collapsible.Trigger>
										{#snippet child({ props })}<Button {...props} variant="link" size="sm" class="h-auto p-0 text-xs">Detail</Button>{/snippet}
									</Collapsible.Trigger>
									<Collapsible.Content>
										<pre class="bg-muted/60 mt-1 max-h-60 max-w-md overflow-auto rounded p-2 text-xs">{JSON.stringify(l.meta, null, 2)}</pre>
									</Collapsible.Content>
								</Collapsible.Root>
							{/if}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Root>
	<Pager page={data.page} totalPages={data.totalPages} onPage={(p) => setParams({ page: p > 1 ? String(p) : '' }, true)} />
{/if}

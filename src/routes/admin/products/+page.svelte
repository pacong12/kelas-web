<script lang="ts">
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import ProductForm from '$lib/components/admin/product-form.svelte';
	import { api } from '$lib/api.js';
	import { rupiah } from '$lib/format.js';
	import { classPlan } from '$lib/learn.js';
	import type { AdminProduct } from '$lib/admin/types.js';

	/** Classes in catalog order. The arrows move a class; the new order is saved right away. */
	let products = $state<AdminProduct[] | null>(null);
	let error = $state<unknown>(null);
	api<AdminProduct[]>('/admin/products').then(
		(list) => (products = list),
		(err) => (error = err)
	);

	let moving = $state(false);
	async function move(index: number, by: -1 | 1) {
		if (!products) return;
		const before = products;
		const next = [...products];
		[next[index], next[index + by]] = [next[index + by], next[index]];
		products = next;
		moving = true;
		try {
			await api('/admin/products/order', { method: 'PUT', body: { ids: next.map((p) => p.id) } });
		} catch (err) {
			products = before;
			toast.error(err instanceof Error ? err.message : 'Gagal menyimpan urutan.');
		} finally {
			moving = false;
		}
	}

	let createOpen = $state(false);
	let creating = $state(false);

	const priceOf = (p: AdminProduct) => classPlan(p.plans.filter((x) => x.isActive))?.price ?? null;
</script>

<PageHeader title="Kelas" description="Urutan di sini sama dengan urutan di katalog.">
	{#snippet actions()}
		<Button onclick={() => (createOpen = true)}><PlusIcon /> Kelas baru</Button>
	{/snippet}
</PageHeader>

{#if error}
	<ErrorAlert {error} />
{:else if !products}
	<Skeleton class="h-64 w-full" />
{:else if products.length === 0}
	<Empty.Root class="border border-dashed">
		<Empty.Header>
			<Empty.Media variant="icon"><BookOpenIcon /></Empty.Media>
			<Empty.Title>Belum ada kelas</Empty.Title>
		</Empty.Header>
		<Empty.Content><Button onclick={() => (createOpen = true)}><PlusIcon /> Kelas baru</Button></Empty.Content>
	</Empty.Root>
{:else}
	<Card.Root class="py-0">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="w-20">Urutan</Table.Head>
					<Table.Head>Kelas</Table.Head>
					<Table.Head>Status</Table.Head>
					<Table.Head class="text-right">Harga</Table.Head>
					<Table.Head></Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each products as p, i (p.id)}
					<Table.Row>
						<Table.Cell>
							<div class="flex">
								<Button
									variant="ghost"
									size="icon-sm"
									disabled={i === 0 || moving}
									onclick={() => move(i, -1)}
									aria-label="Naikkan {p.title}"
								>
									<ArrowUpIcon />
								</Button>
								<Button
									variant="ghost"
									size="icon-sm"
									disabled={i === products.length - 1 || moving}
									onclick={() => move(i, 1)}
									aria-label="Turunkan {p.title}"
								>
									<ArrowDownIcon />
								</Button>
							</div>
						</Table.Cell>
						<Table.Cell>
							<a href="/admin/products/{p.id}" class="font-medium hover:underline">{p.title}</a>
							<div class="text-muted-foreground text-xs">/courses/{p.slug}</div>
						</Table.Cell>
						<Table.Cell>
							<div class="flex flex-wrap gap-1">
								<Badge variant={p.isPublished ? 'default' : 'secondary'}>{p.isPublished ? 'Terbit' : 'Draf'}</Badge>
								{#if p.brandProfileEnabled}<Badge variant="outline">Brand kamu</Badge>{/if}
							</div>
						</Table.Cell>
						<Table.Cell class="text-right tabular-nums">
							{@const price = priceOf(p)}
							{#if price === null}
								<span class="text-muted-foreground">Belum ada harga</span>
							{:else}
								{#if p.compareAtPrice && p.compareAtPrice > price}
									<div class="text-muted-foreground text-xs line-through">{rupiah(p.compareAtPrice)}</div>
								{/if}
								<div class="font-medium">{rupiah(price)}</div>
							{/if}
						</Table.Cell>
						<Table.Cell class="text-right">
							<Button variant="outline" size="sm" href="/admin/products/{p.id}">Kelola</Button>
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</Card.Root>
{/if}

<Dialog.Root bind:open={createOpen}>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>Kelas baru</Dialog.Title>
			<Dialog.Description>Mulai sebagai draf; isi harga dan materi sebelum diterbitkan.</Dialog.Description>
		</Dialog.Header>
		{#if createOpen}
			<ProductForm
				formId="create-product"
				bind:saving={creating}
				onsaved={(p) => {
					createOpen = false;
					toast.success('Kelas dibuat.');
					goto(`/admin/products/${p.id}`);
				}}
			/>
		{/if}
		<Dialog.Footer>
			<Dialog.Close>{#snippet child({ props })}<Button variant="outline" {...props}>Batal</Button>{/snippet}</Dialog.Close>
			<Button type="submit" form="create-product" disabled={creating}>{#if creating}<Spinner />{/if} Buat kelas</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

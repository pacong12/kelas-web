<script lang="ts">
	import DownloadIcon from '@lucide/svelte/icons/download';
	import FileIcon from '@lucide/svelte/icons/file';
	import FolderDownIcon from '@lucide/svelte/icons/folder-down';
	import { toast } from 'svelte-sonner';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import { fileSize } from '$lib/format.js';
	import type { DownloadGroup } from '$lib/types.js';

	/** Class downloads. Each file gets a short-lived signed link from the API when clicked. */
	let { slug }: { slug: string } = $props();

	const data = $derived(api<DownloadGroup[]>(`/courses/${slug}/downloads`));
	let busy = $state<string | null>(null);

	async function download(id: string) {
		busy = id;
		try {
			const { url } = await api<{ url: string; filename: string }>(`/downloads/${id}/link`);
			window.location.href = url; // the signed URL sets Content-Disposition: attachment
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menyiapkan unduhan.');
		} finally {
			busy = null;
		}
	}
</script>

{#await data}
	<Skeleton class="h-32 w-full" />
{:then groups}
	{@const nonEmpty = groups.filter((g) => g.downloads.length > 0)}
	{#if nonEmpty.length === 0}
		<Empty.Root class="border border-dashed">
			<Empty.Header>
				<Empty.Media variant="icon"><FolderDownIcon /></Empty.Media>
				<Empty.Title>Belum ada file unduhan</Empty.Title>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="flex flex-col gap-6">
			{#each nonEmpty as group (group.id)}
				<section class="flex flex-col gap-3">
					<h3 class="font-semibold">{group.name}</h3>
					<Item.Group class="gap-3">
						{#each group.downloads as file (file.id)}
							<Item.Root variant="outline">
								<Item.Media variant="icon"><FileIcon /></Item.Media>
								<Item.Content>
									<Item.Title>{file.title}</Item.Title>
									<Item.Description>
										{[file.asset.filename, fileSize(file.asset.sizeBytes)].filter(Boolean).join(' · ')}
										{#if file.description}<br />{file.description}{/if}
									</Item.Description>
								</Item.Content>
								<Item.Actions>
									<Button variant="outline" size="sm" onclick={() => download(file.id)} disabled={busy === file.id}>
										{#if busy === file.id}<Spinner />{:else}<DownloadIcon />{/if} Unduh
									</Button>
								</Item.Actions>
							</Item.Root>
						{/each}
					</Item.Group>
				</section>
			{/each}
		</div>
	{/if}
{:catch err}
	<ErrorAlert error={err} />
{/await}

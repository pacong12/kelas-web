<script lang="ts">
	import DownloadIcon from '@lucide/svelte/icons/download';
	import PaletteIcon from '@lucide/svelte/icons/palette';
	import { toast } from 'svelte-sonner';
	import { AspectRatio } from '$lib/components/ui/aspect-ratio/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Collapsible from '$lib/components/ui/collapsible/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import CopyButton from '$lib/components/copy-button.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import FilterChips from '$lib/components/filter-chips.svelte';
	import PromptText from '$lib/components/learn/prompt-text.svelte';
	import VideoPreview from '$lib/components/learn/video-preview.svelte';
	import { api, downloadFile } from '$lib/api.js';
	import type { StyleEntry, StyleSheet } from '$lib/types.js';

	/**
	 * Style library ("Perpustakaan gaya"): each style has an example, a recipe file to put in the project
	 * folder, and a prompt asking the AI to redo a video in that style.
	 */
	let { slug }: { slug: string } = $props();

	const data = $derived(api<StyleSheet[]>(`/courses/${slug}/style-sheets`));
	let group = $state('');
	let busy = $state<string | null>(null);

	const settingLabel = (k: string) => k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').toLowerCase();
	const settingValue = (v: unknown) => (v === true ? 'Ya' : v === false ? 'Tidak' : String(v));
	const fileName = (e: StyleEntry) =>
		`${e.name
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '')}.md`;

	/** Filter by group (Terang, Berani, …); falls back to tags for styles without one. */
	const groupsOf = (e: StyleEntry) => (e.group ? [e.group] : e.tags);
	const allGroups = (sheets: StyleSheet[]) => [...new Set(sheets.flatMap((s) => s.entries.flatMap(groupsOf)))];
	const shown = (sheets: StyleSheet[]) =>
		sheets
			.map((s) => ({ ...s, entries: s.entries.filter((e) => !group || groupsOf(e).includes(group)) }))
			.filter((s) => s.entries.length);

	async function download(e: StyleEntry) {
		busy = e.id;
		try {
			await downloadFile(`/style-entries/${e.id}/file`, fileName(e));
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal mengunduh file gaya.');
		} finally {
			busy = null;
		}
	}
</script>

{#await data}
	<Skeleton class="h-48 w-full" />
{:then sheets}
	{#if sheets.every((s) => s.entries.length === 0)}
		<Empty.Root class="border border-dashed">
			<Empty.Header>
				<Empty.Media variant="icon"><PaletteIcon /></Empty.Media>
				<Empty.Title>Belum ada gaya</Empty.Title>
			</Empty.Header>
		</Empty.Root>
	{:else}
		{@const groups = allGroups(sheets)}
		{@const list = shown(sheets)}
		<div class="flex flex-col gap-8">
			<ol class="text-muted-foreground grid gap-3 text-sm sm:grid-cols-3">
				<li><span class="text-foreground font-medium">1. Pilih gaya.</span> Lihat contohnya di kartu.</li>
				<li><span class="text-foreground font-medium">2. Unduh file .md.</span> Taruh di folder proyek.</li>
				<li><span class="text-foreground font-medium">3. Salin prompt.</span> Kirim ke AI untuk merevisi videomu.</li>
			</ol>
			{#if groups.length > 1}
				<FilterChips label="Kelompok gaya" options={groups.map((g) => ({ value: g, label: g }))} bind:value={group} />
			{/if}
			{#each list as sheet (sheet.id)}
				<section class="flex flex-col gap-3">
					{#if list.length > 1 || sheet.description}
						<div>
							<h3 class="font-semibold">{sheet.title}</h3>
							{#if sheet.description}<p class="text-muted-foreground text-sm">{sheet.description}</p>{/if}
						</div>
					{/if}
					<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
						{#each sheet.entries as entry (entry.id)}
							{@const video = entry.video ?? (entry.preview?.kind === 'VIDEO' ? entry.preview : null)}
							{@const image = entry.previewImage ?? (entry.preview?.kind === 'IMAGE' ? entry.preview.url : null)}
							{@const copyText = entry.revisionPrompt ?? entry.promptText}
							<Card.Root size="sm" class="overflow-hidden {video || image ? 'pt-0' : ''}">
								{#if video?.url && video.provider !== 'YOUTUBE'}
									<!-- Video hasil gaya sebagai thumbnail: diputar tanpa suara & berulang, gambar preview jadi poster -->
									<AspectRatio ratio={16 / 9} class="bg-muted">
										<video
											src={video.url}
											poster={image ?? undefined}
											class="size-full object-cover"
											autoplay
											muted
											loop
											playsinline
											preload="metadata"
											aria-label="Contoh hasil {entry.name}"
										></video>
									</AspectRatio>
								{:else if video}
									<VideoPreview {video} title={entry.name} />
								{:else if image}
									<AspectRatio ratio={16 / 9} class="bg-muted">
										<img src={image} alt={entry.name} class="size-full object-cover" loading="lazy" />
									</AspectRatio>
								{/if}
								<Card.Header>
									<Card.Title>{entry.name}</Card.Title>
									{#if entry.tagline}<Card.Description>{entry.tagline}</Card.Description>{/if}
									{#if entry.group}<Card.Action><Badge variant="secondary">{entry.group}</Badge></Card.Action>{/if}
								</Card.Header>
								<Card.Content class="flex flex-1 flex-col gap-3">
									{#if entry.description}
										<p class="text-muted-foreground line-clamp-4 text-sm">{entry.description}</p>
									{/if}
									{#if entry.suitedFor}
										<p class="text-sm"><span class="font-medium">Cocok:</span> {entry.suitedFor}</p>
									{/if}
									{#if entry.promptText || (entry.settings && Object.keys(entry.settings).length)}
										<Collapsible.Root>
											<Collapsible.Trigger>
												{#snippet child({ props })}
													<Button {...props} variant="link" size="sm" class="h-auto p-0">Detail gaya</Button>
												{/snippet}
											</Collapsible.Trigger>
											<Collapsible.Content class="flex flex-col gap-3 pt-3">
												{#if entry.promptText}<PromptText text={entry.promptText} />{/if}
												{#if entry.settings && Object.keys(entry.settings).length}
													<dl class="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
														{#each Object.entries(entry.settings) as [key, value] (key)}
															<dt class="text-muted-foreground capitalize">{settingLabel(key)}</dt>
															<dd class="text-right font-medium tabular-nums">{settingValue(value)}</dd>
														{/each}
													</dl>
												{/if}
											</Collapsible.Content>
										</Collapsible.Root>
									{/if}
								</Card.Content>
								{#if entry.hasFile || copyText}
									<Card.Footer class="mt-auto flex-wrap gap-2">
										{#if entry.hasFile}
											<Button size="sm" onclick={() => download(entry)} disabled={busy === entry.id}>
												{#if busy === entry.id}<Spinner />{:else}<DownloadIcon />{/if} Unduh gaya
											</Button>
										{/if}
										{#if copyText}<CopyButton value={copyText} label="Salin prompt" />{/if}
									</Card.Footer>
								{/if}
							</Card.Root>
						{/each}
					</div>
				</section>
			{/each}
		</div>
	{/if}
{:catch err}
	<ErrorAlert error={err} />
{/await}

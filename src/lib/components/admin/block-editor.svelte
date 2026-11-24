<script lang="ts">
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import type { AdminBlock } from '$lib/admin/types.js';

	/**
	 * Lesson content, edited in place (the page saves the whole list). Content shapes are the ones the
	 * member page renders: MARKDOWN {text}, CALLOUT {tone,title,text}, CODE {language,title,code},
	 * IMAGE {url,alt,caption}, LINK {url,label}.
	 */
	let { blocks = $bindable() }: { blocks: AdminBlock[] } = $props();

	const TYPES: { type: AdminBlock['type']; label: string; empty: Record<string, unknown> }[] = [
		{ type: 'MARKDOWN', label: 'Teks', empty: { text: '' } },
		{ type: 'CALLOUT', label: 'Kotak info', empty: { tone: 'info', title: '', text: '' } },
		{ type: 'CODE', label: 'Kode', empty: { language: '', title: '', code: '' } },
		{ type: 'IMAGE', label: 'Gambar', empty: { url: '', alt: '', caption: '' } },
		{ type: 'LINK', label: 'Tautan', empty: { url: '', label: '' } }
	];
	const TONES = [
		{ value: 'info', label: 'Info' },
		{ value: 'tip', label: 'Tips' },
		{ value: 'warning', label: 'Peringatan' },
		{ value: 'danger', label: 'Bahaya' }
	];
	const labelOf = (t: AdminBlock['type']) => TYPES.find((x) => x.type === t)?.label ?? t;

	function add(type: AdminBlock['type']) {
		blocks = [...blocks, { type, content: structuredClone(TYPES.find((t) => t.type === type)!.empty) }];
	}
	function move(i: number, by: -1 | 1) {
		const next = [...blocks];
		[next[i], next[i + by]] = [next[i + by], next[i]];
		blocks = next;
	}
	const remove = (i: number) => (blocks = blocks.filter((_, j) => j !== i));

	/** Two-way binding to a content field, as a string */
	const field = (b: AdminBlock, key: string) => ({
		get value() {
			return String(b.content[key] ?? '');
		},
		set value(v: string) {
			b.content[key] = v;
		}
	});
</script>

<div class="flex flex-col gap-3">
	{#each blocks as block, i (block)}
		<div class="flex flex-col gap-3 rounded-lg border p-3">
			<div class="flex items-center justify-between gap-2">
				<Badge variant="secondary">{labelOf(block.type)}</Badge>
				<div class="flex">
					<Button variant="ghost" size="icon-sm" disabled={i === 0} onclick={() => move(i, -1)} aria-label="Naikkan blok">
						<ArrowUpIcon />
					</Button>
					<Button variant="ghost" size="icon-sm" disabled={i === blocks.length - 1} onclick={() => move(i, 1)} aria-label="Turunkan blok">
						<ArrowDownIcon />
					</Button>
					<Button variant="ghost" size="icon-sm" onclick={() => remove(i)} aria-label="Hapus blok"><Trash2Icon /></Button>
				</div>
			</div>
			{#if block.type === 'MARKDOWN'}
				{@const text = field(block, 'text')}
				<Textarea bind:value={text.value} rows={5} placeholder="Markdown: **tebal**, - daftar, | tabel |" aria-label="Teks" />
			{:else if block.type === 'CALLOUT'}
				{@const tone = field(block, 'tone')}
				{@const title = field(block, 'title')}
				{@const text = field(block, 'text')}
				<div class="grid gap-3 sm:grid-cols-[10rem_1fr]">
					<Select.Root type="single" bind:value={tone.value}>
						<Select.Trigger aria-label="Jenis kotak">{TONES.find((t) => t.value === tone.value)?.label ?? 'Info'}</Select.Trigger>
						<Select.Content>{#each TONES as t (t.value)}<Select.Item value={t.value} label={t.label} />{/each}</Select.Content>
					</Select.Root>
					<Input bind:value={title.value} placeholder="Judul (opsional)" aria-label="Judul kotak" />
				</div>
				<Textarea bind:value={text.value} rows={3} placeholder="Isi" aria-label="Isi kotak" />
			{:else if block.type === 'CODE'}
				{@const lang = field(block, 'language')}
				{@const title = field(block, 'title')}
				{@const code = field(block, 'code')}
				<div class="grid gap-3 sm:grid-cols-2">
					<Input bind:value={lang.value} placeholder="Bahasa, mis. tsx" aria-label="Bahasa kode" />
					<Input bind:value={title.value} placeholder="Nama file (opsional), mis. src/Root.tsx" aria-label="Nama file" />
				</div>
				<Textarea bind:value={code.value} rows={8} class="font-mono text-xs" aria-label="Kode" />
			{:else if block.type === 'IMAGE'}
				{@const url = field(block, 'url')}
				{@const alt = field(block, 'alt')}
				{@const caption = field(block, 'caption')}
				<Input bind:value={url.value} placeholder="https://… (URL gambar)" aria-label="URL gambar" />
				<div class="grid gap-3 sm:grid-cols-2">
					<Input bind:value={alt.value} placeholder="Teks alternatif" aria-label="Teks alternatif" />
					<Input bind:value={caption.value} placeholder="Keterangan (opsional)" aria-label="Keterangan" />
				</div>
			{:else if block.type === 'LINK'}
				{@const url = field(block, 'url')}
				{@const label = field(block, 'label')}
				<div class="grid gap-3 sm:grid-cols-2">
					<Input bind:value={label.value} placeholder="Teks tautan" aria-label="Teks tautan" />
					<Input bind:value={url.value} placeholder="https://…" aria-label="URL tautan" />
				</div>
			{/if}
		</div>
	{:else}
		<p class="text-muted-foreground text-sm">Belum ada isi.</p>
	{/each}

	<div>
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}<Button {...props} variant="outline" size="sm"><PlusIcon /> Tambah blok</Button>{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start">
				{#each TYPES as t (t.type)}<DropdownMenu.Item onclick={() => add(t.type)}>{t.label}</DropdownMenu.Item>{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</div>
</div>

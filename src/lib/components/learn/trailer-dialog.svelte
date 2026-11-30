<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import VideoPlayer from '$lib/components/learn/video-player.svelte';
	import { api } from '$lib/api.js';
	import type { Media } from '$lib/types.js';

	/**
	 * Free trailer on the sales page: a preview lesson's video, playable by anyone (accounts only
	 * exist after a purchase, so this needs no sign-in). Only the video; the lesson's material stays
	 * for buyers.
	 */
	let {
		slug,
		lessonId = $bindable<string | null>(null),
		buyHref
	}: { slug: string; lessonId?: string | null; buyHref: string } = $props();

	type Trailer = { id: string; title: string; summary: string | null; video: Media | null };
	let trailer = $state<Trailer | null>(null);
	let error = $state<unknown>(null);

	$effect(() => {
		const id = lessonId;
		trailer = null;
		error = null;
		if (!id) return;
		api<Trailer>(`/catalog/${slug}/preview/${id}`, { auth: false }).then(
			(t) => (trailer = t),
			(e) => (error = e)
		);
	});

	const open = $derived(!!lessonId);
</script>

<Dialog.Root open={open} onOpenChange={(o) => !o && (lessonId = null)}>
	<Dialog.Content class="gap-0 overflow-hidden p-0 sm:max-w-3xl">
		<div class="bg-black">
			{#if error}
				<div class="p-6"><ErrorAlert {error} /></div>
			{:else if !trailer}
				<Skeleton class="aspect-video w-full rounded-none" />
			{:else if trailer.video}
				{#key trailer.id}<VideoPlayer video={trailer.video} autoplay />{/key}
			{/if}
		</div>
		<div class="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
			<div class="min-w-0">
				<p class="text-hot font-mono text-xs tracking-[0.18em] uppercase">Trailer gratis</p>
				<Dialog.Title class="mt-1 text-xl font-semibold">{trailer?.title ?? 'Memuat…'}</Dialog.Title>
				{#if trailer?.summary}<Dialog.Description class="text-muted-foreground mt-1 text-sm">{trailer.summary}</Dialog.Description>{/if}
			</div>
			<Button href={buyHref} onclick={() => (lessonId = null)} class="shrink-0">Pilih paket</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>

<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { ProductState, setProductState } from '$lib/admin/product-context.svelte.js';
	import { cn } from '$lib/utils.js';
	import type { LayoutProps } from './$types';

	/** Managing one class: header plus its tabs (Detail, Kurikulum, library tools). */
	let { children }: LayoutProps = $props();

	const state = new ProductState(page.params.id!);
	setProductState(state);
	state.load();

	const base = $derived(`/admin/products/${state.id}`);
	const TABS = [
		{ href: '', title: 'Detail' },
		{ href: '/kurikulum', title: 'Kurikulum' },
		{ href: '/prompt', title: 'Prompt' },
		{ href: '/gaya', title: 'Gaya edit' },
		{ href: '/kamus', title: 'Kamus' },
		{ href: '/unduhan', title: 'Unduhan' },
		{ href: '/checklist', title: 'Checklist' }
	];
	const active = (href: string) =>
		href ? page.url.pathname.startsWith(base + href) : page.url.pathname === base;
</script>

<svelte:head><title>{state.product?.title ?? 'Kelas'} · Admin · framix</title></svelte:head>

<div>
	<Button variant="ghost" size="sm" href="/admin/products" class="-ml-2"><ArrowLeftIcon /> Kelas</Button>
</div>

{#if state.error}
	<ErrorAlert error={state.error} />
{:else if !state.product}
	<Skeleton class="h-10 w-72" />
	<Skeleton class="h-96 w-full" />
{:else}
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div class="flex flex-col gap-1">
			<div class="flex flex-wrap items-center gap-2">
				<h1 class="text-2xl font-semibold tracking-tight">{state.product.title}</h1>
				<Badge variant={state.product.isPublished ? 'default' : 'secondary'}>
					{state.product.isPublished ? 'Terbit' : 'Draf'}
				</Badge>
			</div>
			<p class="text-muted-foreground text-sm">/courses/{state.product.slug}</p>
		</div>
		<Button variant="outline" href="/courses/{state.product.slug}" target="_blank" rel="noopener">
			Lihat halaman jual <ExternalLinkIcon />
		</Button>
	</div>

	<nav aria-label="Menu kelas" class="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
		<div class="bg-muted inline-flex gap-1 rounded-lg p-1">
			{#each TABS as t (t.href)}
				{@const on = active(t.href)}
				<Button
					href={base + t.href}
					size="sm"
					variant="ghost"
					aria-current={on ? 'page' : undefined}
					class={cn('shrink-0', on && 'bg-background hover:bg-background shadow-sm')}
				>
					{t.title}
				</Button>
			{/each}
		</div>
	</nav>

	{@render children()}
{/if}

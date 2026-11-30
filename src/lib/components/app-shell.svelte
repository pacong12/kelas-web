<script lang="ts">
	import { page } from '$app/state';
	import * as Breadcrumb from '$lib/components/ui/breadcrumb/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import AppSidebar from '$lib/components/app-sidebar.svelte';
	import ModeToggle from '$lib/components/mode-toggle.svelte';
	import VerifyEmailBanner from '$lib/components/verify-email-banner.svelte';
	import { currentItem, type NavArea } from '$lib/navigation.js';
	import type { Snippet } from 'svelte';

	/** Sidebar layout used by the member area and the admin panel. */
	let { area, children }: { area: NavArea; children: Snippet } = $props();

	const current = $derived(currentItem(area, page.url.pathname));
</script>

<Sidebar.Provider>
	<AppSidebar {area} />
	<!-- min-w-0: wide content (tables) scrolls inside its card instead of widening the page -->
	<Sidebar.Inset class="min-w-0 bg-transparent">
		<header class="bg-background/75 border-border sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b px-4 backdrop-blur-xl md:px-6">
			<Sidebar.Trigger class="-ml-1" />
			<Separator orientation="vertical" class="mr-2 data-vertical:h-4 data-vertical:self-center" />
			<Breadcrumb.Root>
				<Breadcrumb.List>
					<Breadcrumb.Item class="hidden md:block">
						<Breadcrumb.Link href={area.home}>{area.name}</Breadcrumb.Link>
					</Breadcrumb.Item>
					{#if current && current.href !== area.home}
						<Breadcrumb.Separator class="hidden md:block" />
						<Breadcrumb.Item>
							<Breadcrumb.Page>{current.title}</Breadcrumb.Page>
						</Breadcrumb.Item>
					{/if}
				</Breadcrumb.List>
			</Breadcrumb.Root>
			<div class="ml-auto"><ModeToggle /></div>
		</header>
		<div class="app-content flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-8 [&>*]:min-w-0" style="view-transition-name: page">
			<VerifyEmailBanner />
			{@render children()}
		</div>
	</Sidebar.Inset>
</Sidebar.Provider>

<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import Logo from '$lib/components/logo.svelte';
	import NavUser from '$lib/components/nav-user.svelte';
	import { isActive, type NavArea } from '$lib/navigation.js';

	/** Shared sidebar for the member area and the admin panel; only the menu (`area`) differs. */
	let { area }: { area: NavArea } = $props();

	const sidebar = Sidebar.useSidebar();

	// On mobile the sidebar is a sheet: close it after following a link
	afterNavigate(() => sidebar.setOpenMobile(false));
</script>

<Sidebar.Root collapsible="icon">
	<Sidebar.Header>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton size="lg">
					{#snippet child({ props })}
						<a href={area.home} {...props}>
							<!-- `!` beats the menu button's [&_svg]:size-4; 32px also fits the collapsed (icon) button exactly -->
							<Logo class="size-8!" />
							<div class="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
								<span class="font-display truncate text-lg font-bold tracking-tight">framix</span>
								<span class="text-muted-foreground truncate text-xs">{area.name}</span>
							</div>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Header>

	<Sidebar.Content>
		{#each area.groups as group (group.label)}
			<Sidebar.Group>
				<Sidebar.GroupLabel class="truncate" title={group.label}>{group.label}</Sidebar.GroupLabel>
				<Sidebar.Menu>
					{#each group.items as item (item.href)}
						<Sidebar.MenuItem>
							<Sidebar.MenuButton isActive={isActive(item, page.url.pathname)} tooltipContent={item.title}>
								{#snippet child({ props })}
									<a href={item.href} {...props}>
										<item.icon />
										<span>{item.title}</span>
									</a>
								{/snippet}
							</Sidebar.MenuButton>
							{#if item.badge}<Sidebar.MenuBadge>{item.badge}</Sidebar.MenuBadge>{/if}
						</Sidebar.MenuItem>
					{/each}
				</Sidebar.Menu>
			</Sidebar.Group>
		{/each}
	</Sidebar.Content>

	<Sidebar.Footer>
		<NavUser />
	</Sidebar.Footer>
	<Sidebar.Rail />
</Sidebar.Root>

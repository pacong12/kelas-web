<script lang="ts">
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import GraduationCapIcon from '@lucide/svelte/icons/graduation-cap';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import UserCogIcon from '@lucide/svelte/icons/user-cog';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import { auth, logout } from '$lib/auth.svelte.js';

	const sidebar = Sidebar.useSidebar();
	const inAdmin = $derived(page.url.pathname === '/admin' || page.url.pathname.startsWith('/admin/'));

	async function doLogout() {
		await logout();
		await goto('/');
	}
</script>

{#if auth.user}
	{@const initial = auth.user.name.slice(0, 1).toUpperCase()}
	<Sidebar.Menu>
		<Sidebar.MenuItem>
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Sidebar.MenuButton size="lg" class="data-[state=open]:bg-sidebar-accent" {...props}>
							<Avatar.Root class="size-8 rounded-lg">
								<Avatar.Fallback class="rounded-lg">{initial}</Avatar.Fallback>
							</Avatar.Root>
							<div class="grid flex-1 text-left text-sm leading-tight">
								<span class="truncate font-medium">{auth.user?.name}</span>
								<span class="text-muted-foreground truncate text-xs">{auth.user?.email}</span>
							</div>
							<ChevronsUpDownIcon class="ml-auto size-4" />
						</Sidebar.MenuButton>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content
					class="w-(--bits-dropdown-menu-anchor-width) min-w-56"
					side={sidebar.isMobile ? 'bottom' : 'right'}
					align="end"
					sideOffset={4}
				>
					<DropdownMenu.Label class="font-normal">
						<div class="grid text-sm leading-tight">
							<span class="truncate font-medium">{auth.user.name}</span>
							<span class="text-muted-foreground truncate text-xs">{auth.user.email}</span>
						</div>
					</DropdownMenu.Label>
					<DropdownMenu.Separator />
					<DropdownMenu.Group>
						<DropdownMenu.Item onSelect={() => goto('/account')}><UserCogIcon /> Profil & keamanan</DropdownMenu.Item>
						{#if auth.user.role === 'SUPERADMIN'}
							{#if inAdmin}
								<DropdownMenu.Item onSelect={() => goto('/learn')}><GraduationCapIcon /> Area belajar</DropdownMenu.Item>
							{:else}
								<DropdownMenu.Item onSelect={() => goto('/admin')}><ShieldCheckIcon /> Panel admin</DropdownMenu.Item>
							{/if}
						{/if}
					</DropdownMenu.Group>
					<DropdownMenu.Separator />
					<DropdownMenu.Item onSelect={doLogout}><LogOutIcon /> Keluar</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</Sidebar.MenuItem>
	</Sidebar.Menu>
{/if}

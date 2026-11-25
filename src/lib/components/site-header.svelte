<script lang="ts">
	import ModeToggle from '$lib/components/mode-toggle.svelte';
	import GraduationCapIcon from '@lucide/svelte/icons/graduation-cap';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import UserIcon from '@lucide/svelte/icons/user';
	import { goto } from '$app/navigation';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import Logo from '$lib/components/logo.svelte';
	import { auth, logout } from '$lib/auth.svelte.js';

	async function doLogout() {
		await logout();
		await goto('/');
	}
</script>

<header class="bg-background/90 border-bh-edge dark:border-foreground/25 sticky top-0 z-20 border-b-2 backdrop-blur">
	<div class="bh-stripe h-1" aria-hidden="true"></div>
	<div class="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
		<a href="/" class="group flex items-center gap-2 font-semibold" aria-label="framix — beranda">
			<Logo class="bh-motion transition-transform duration-500 group-hover:rotate-90" />
			<span class="font-display text-2xl font-bold tracking-tight" aria-hidden="true">framix</span>
		</a>

		<div class="ml-auto flex items-center gap-2">
			<ModeToggle />
			{#if !auth.ready}
				<Skeleton class="h-8 w-20" />
			{:else if auth.user}
				<DropdownMenu.Root>
					<DropdownMenu.Trigger class="rounded-full" aria-label="Menu akun">
						<Avatar.Root class="size-8">
							<Avatar.Fallback>{auth.user.name.slice(0, 1).toUpperCase()}</Avatar.Fallback>
						</Avatar.Root>
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" class="w-56">
						<DropdownMenu.Label class="flex flex-col font-normal">
							<span class="truncate font-medium">{auth.user.name}</span>
							<span class="text-muted-foreground truncate text-xs">{auth.user.email}</span>
						</DropdownMenu.Label>
						<DropdownMenu.Separator />
						<DropdownMenu.Item onSelect={() => goto('/learn')}>
							<GraduationCapIcon /> Kelas saya
						</DropdownMenu.Item>
						{#if auth.user.role === 'SUPERADMIN'}
							<DropdownMenu.Item onSelect={() => goto('/admin')}>
								<ShieldCheckIcon /> Panel admin
							</DropdownMenu.Item>
						{/if}
						<DropdownMenu.Item onSelect={() => goto('/account')}>
							<UserIcon /> Akun saya
						</DropdownMenu.Item>
						<DropdownMenu.Item onSelect={doLogout}>
							<LogOutIcon /> Keluar
						</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			{:else}
				<Button variant="ghost" size="sm" href="/#katalog" class="hidden sm:inline-flex">Katalog</Button>
				<Button variant="ghost" size="sm" href="/login">Masuk</Button>
				<Button size="sm" href="/register">Daftar</Button>
			{/if}
		</div>
	</div>
</header>

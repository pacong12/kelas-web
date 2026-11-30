<script lang="ts">
	import ModeToggle from '$lib/components/mode-toggle.svelte';
	import GraduationCapIcon from '@lucide/svelte/icons/graduation-cap';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import UserIcon from '@lucide/svelte/icons/user';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import BrandMark from '$lib/components/brand-mark.svelte';
	import { auth, logout } from '$lib/auth.svelte.js';

	async function doLogout() {
		await logout();
		await goto('/');
	}

	const LINKS = [
		{ href: '/#cara-kerja', label: 'Cara kerja' },
		{ href: '/courses', label: 'Kelas' },
		{ href: '/courses#bundel', label: 'Promo bundel' },
		{ href: '/#faq', label: 'FAQ' }
	];
	const DESKTOP = LINKS.filter((l) => l.label !== 'Promo bundel');
	const TONES = ['var(--primary)', 'var(--hot)', 'var(--bh-yellow)', 'var(--dim)'];

	// Phone menu: a panel under the header; closes on navigation and Escape, page doesn't scroll behind
	let menuOpen = $state(false);
	afterNavigate(() => (menuOpen = false));
	$effect(() => {
		document.documentElement.style.overflow = menuOpen ? 'hidden' : '';
		return () => (document.documentElement.style.overflow = '');
	});
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (menuOpen = false)} />

<header class="bg-background/75 border-border sticky top-0 z-20 border-b backdrop-blur-xl">
	<div class="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4">
		<BrandMark />

		<nav aria-label="Menu utama" class="hidden items-center gap-7 text-sm md:flex">
			{#each DESKTOP as link (link.href)}
				{@const current = link.href === '/courses' && page.url.pathname.startsWith('/courses')}
				<a
					href={link.href}
					aria-current={current ? 'page' : undefined}
					class="text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground relative transition-colors aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:-bottom-1.5 aria-[current=page]:after:h-0.5 aria-[current=page]:after:rounded-full aria-[current=page]:after:bg-[var(--hot)]"
					>{link.label}</a
				>
			{/each}
		</nav>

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
				<Button variant="outline" href="/login" class="hidden sm:inline-flex">Masuk</Button>
				<Button href="/courses" class="hidden sm:inline-flex">Beli kelas</Button>
			{/if}
			<!-- Phone menu toggle: three bars morph into an X -->
			<button
				type="button"
				class="burger border-border grid size-9 place-items-center rounded-full border md:hidden"
				class:open={menuOpen}
				aria-expanded={menuOpen}
				aria-controls="menu-hp"
				aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
				onclick={() => (menuOpen = !menuOpen)}
			>
				<span class="bars" aria-hidden="true"><span></span><span></span><span></span></span>
			</button>
		</div>
	</div>

	{#if menuOpen}
		<nav id="menu-hp" aria-label="Menu" class="panel bg-background absolute inset-x-0 top-full z-30 h-[calc(100dvh-4rem)] flex flex-col overflow-y-auto px-4 pt-6 pb-8 md:hidden">
			<span class="sh circle" aria-hidden="true"></span>
			<span class="sh quarter" aria-hidden="true"></span>
			<ul class="flex flex-col">
				{#each LINKS as link, i (link.href)}
					<li class="item border-border border-b" style="--i:{i}; --t:{TONES[i % TONES.length]}">
						<a href={link.href} class="group flex items-center gap-4 py-4">
							<span class="num font-mono text-xs">{String(i + 1).padStart(2, '0')}</span>
							<span class="display text-4xl">{link.label}</span>
							<span class="bar ml-auto h-1 w-6 rounded-full"></span>
						</a>
					</li>
				{/each}
			</ul>
			<div class="item mt-auto flex flex-col gap-3 pt-10" style="--i:{LINKS.length}">
				{#if auth.user}
					<Button size="lg" href="/learn">Kelas saya</Button>
					{#if auth.user.role === 'SUPERADMIN'}<Button size="lg" variant="outline" href="/admin">Panel admin</Button>{/if}
					<Button size="lg" variant="ghost" onclick={doLogout}>Keluar</Button>
				{:else}
					<Button size="lg" href="/courses">Beli kelas</Button>
					<Button size="lg" variant="outline" href="/login">Sudah beli? Masuk</Button>
				{/if}
			</div>
		</nav>
	{/if}
	<!-- Reading progress: grows with the page scroll (CSS scroll timeline) -->
	<div class="scroll-progress bg-foreground/50 absolute inset-x-0 -bottom-px h-px" aria-hidden="true"></div>
</header>

<style>
	/* Burger → X */
	.bars {
		position: relative;
		display: block;
		width: 1rem;
		height: 0.75rem;
	}
	.bars span {
		position: absolute;
		left: 0;
		right: 0;
		height: 2px;
		border-radius: 2px;
		background: currentColor;
		transition:
			transform 350ms cubic-bezier(0.65, 0, 0.35, 1),
			opacity 200ms;
	}
	.bars span:nth-child(1) {
		top: 0;
	}
	.bars span:nth-child(2) {
		top: calc(50% - 1px);
	}
	.bars span:nth-child(3) {
		bottom: 0;
	}
	.open .bars span:nth-child(1) {
		transform: translateY(0.3125rem) rotate(45deg);
	}
	.open .bars span:nth-child(2) {
		opacity: 0;
		transform: scaleX(0);
	}
	.open .bars span:nth-child(3) {
		transform: translateY(-0.3125rem) rotate(-45deg);
	}
	.burger:active {
		transform: scale(0.92);
	}

	/* Panel drops in; links rise one after another */
	.panel {
		isolation: isolate;
		overflow-x: clip;
		animation: drop 380ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	@keyframes drop {
		from {
			opacity: 0;
			transform: translateY(-12px);
		}
	}
	.item {
		animation: rise 520ms cubic-bezier(0.22, 1, 0.36, 1) calc(80ms + var(--i) * 60ms) both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(16px);
		}
	}
	.num {
		color: var(--hot);
	}
	.bar {
		background: var(--t);
		transition: width 400ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.group:active .bar,
	.group:hover .bar {
		width: 2.5rem;
	}
	/* Logo shapes in the corner */
	.sh {
		position: absolute;
		z-index: -1;
		opacity: 0.12;
		pointer-events: none;
	}
	.circle {
		right: -4rem;
		bottom: 6rem;
		width: 12rem;
		height: 12rem;
		border-radius: 50%;
		background: var(--primary);
	}
	.quarter {
		left: -2rem;
		bottom: -2rem;
		width: 8rem;
		height: 8rem;
		border-radius: 0 100% 0 0;
		background: var(--bh-yellow);
	}
	@media (prefers-reduced-motion: reduce) {
		.panel,
		.item {
			animation: none;
		}
	}
</style>

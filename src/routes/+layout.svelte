<script lang="ts">
	import '../app.css';
	import { ModeWatcher } from 'mode-watcher';
	import favicon from '$lib/assets/favicon.svg';
	import { Toaster } from '$lib/components/ui/sonner/index.js';
	import { restoreSession } from '$lib/auth.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	restoreSession();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>framix</title>
</svelte:head>

<!-- Transitions stay on: the theme toggle animates the switch itself (mode-toggle.svelte) -->
<ModeWatcher disableTransitions={false} defaultMode="dark" />
<Toaster richColors />

{@render children()}

<script lang="ts">
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import { mode, setMode } from 'mode-watcher';
	import { Switch } from '$lib/components/ui/switch/index.js';

	/**
	 * Light / dark switch. Until the visitor flips it the site follows the system theme; after that the
	 * choice is saved in this browser by mode-watcher.
	 */
	const dark = $derived(mode.current === 'dark');
</script>

<div class="flex items-center gap-1.5">
	<SunIcon class="text-muted-foreground size-4" aria-hidden="true" />
	<Switch checked={dark} onCheckedChange={(on) => setMode(on ? 'dark' : 'light')} aria-label="Mode gelap" />
	<MoonIcon class="text-muted-foreground size-4" aria-hidden="true" />
</div>

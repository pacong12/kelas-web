<script lang="ts">
	import { cn } from '$lib/utils.js';

	/**
	 * Hero illustration in the logo's language: blue fields split by black bars, a red sun, a yellow
	 * triangle, plus a "play" tile and a timeline strip that hint at video editing.
	 */
	let { class: className }: { class?: string } = $props();
</script>

<svg viewBox="0 0 400 400" class={cn('h-auto w-full', className)} role="img" aria-label="Ilustrasi framix">
	<rect width="400" height="400" fill="#1E3F8F" />
	<!-- top-left: the sun -->
	<circle cx="110" cy="110" r="78" fill="#D72B1F" />
	<!-- right column: a cream tile with a play button -->
	<rect x="250" y="0" width="150" height="160" fill="#F3EDE2" />
	<path d="M305 52v56l46-28z" fill="#141414" />
	<!-- bottom-right: the triangle -->
	<path d="M400 230V400H230Z" fill="#F2B705" />
	<!-- bottom-left: timeline clips -->
	<rect x="24" y="300" width="84" height="22" fill="#F2B705" />
	<rect x="116" y="300" width="56" height="22" fill="#F3EDE2" />
	<rect x="24" y="332" width="40" height="22" fill="#D72B1F" />
	<rect x="72" y="332" width="100" height="22" fill="#F3EDE2" />
	<rect x="132" y="282" width="4" height="90" fill="#F2B705" />
	<!-- black grid -->
	<path d="M240 0h12v400h-12zM0 214h400v12H0zM240 154h160v8H240zM0 264h240v6H0z" fill="#141414" />
</svg>

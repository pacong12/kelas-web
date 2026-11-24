<script lang="ts">
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Empty from '$lib/components/ui/empty/index.js';
</script>

<Empty.Root class="py-24">
	<Empty.Header>
		<Empty.Media variant="icon"><CircleAlertIcon /></Empty.Media>
		<Empty.Title>{page.status === 404 ? 'Halaman tidak ditemukan' : 'Terjadi kesalahan'}</Empty.Title>
		<Empty.Description>{page.error?.message}</Empty.Description>
	</Empty.Header>
	<Empty.Content><Button href="/">Ke beranda</Button></Empty.Content>
</Empty.Root>

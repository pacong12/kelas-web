<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import InvoiceView from '$lib/components/invoice-view.svelte';
</script>

<div>
	<Button variant="ghost" size="sm" href="/account/orders" class="-ml-2"><ArrowLeftIcon /> Riwayat pembelian</Button>
</div>
<InvoiceView endpoint="/auth/me/orders/{encodeURIComponent(page.params.orderNo!)}/invoice" />

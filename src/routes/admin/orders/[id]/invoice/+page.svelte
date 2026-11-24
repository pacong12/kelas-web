<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button/index.js';
	import InvoiceView from '$lib/components/invoice-view.svelte';
</script>

<div>
	<Button variant="ghost" size="sm" href="/admin/orders/{page.params.id}" class="-ml-2"><ArrowLeftIcon /> Order</Button>
</div>
<InvoiceView endpoint="/admin/orders/{page.params.id}/invoice" />

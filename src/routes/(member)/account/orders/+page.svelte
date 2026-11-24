<script lang="ts">
	import OrderHistory from '$lib/components/account/order-history.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
</script>

<div class="flex flex-col gap-6">
	<PageHeader title="Riwayat pembelian" description="Semua pembelian dengan email akunmu, termasuk yang belum dibayar." />
	<OrderHistory />
</div>

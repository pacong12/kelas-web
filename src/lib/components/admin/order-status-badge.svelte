<script lang="ts">
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge/index.js';
	import type { OrderStatus } from '$lib/types.js';

	let { status }: { status: OrderStatus } = $props();

	const STATUS: Record<OrderStatus, { label: string; variant: BadgeVariant }> = {
		PENDING: { label: 'Menunggu pembayaran', variant: 'outline' },
		PAID: { label: 'Lunas', variant: 'default' },
		EXPIRED: { label: 'Kedaluwarsa', variant: 'secondary' },
		FAILED: { label: 'Gagal', variant: 'destructive' },
		REFUNDED: { label: 'Dikembalikan', variant: 'secondary' }
	};
</script>

<Badge variant={STATUS[status]?.variant ?? 'outline'}>{STATUS[status]?.label ?? status}</Badge>

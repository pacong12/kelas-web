<script lang="ts">
	import { toast } from 'svelte-sonner';
	import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Item from '$lib/components/ui/item/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { api } from '$lib/api.js';
	import { auth } from '$lib/auth.svelte.js';
	import { loadOwnedCourses } from '$lib/learning.svelte.js';
	import { date } from '$lib/format.js';
	import { tierName } from '$lib/learn.js';
	import type { MyCourse } from '$lib/types.js';

	/** The classes this account can open: plan, how long access lasts, and progress. */
	let progress = $state<Record<string, MyCourse>>({});
	function loadProgress() {
		api<MyCourse[]>('/courses').then(
			(list) => (progress = Object.fromEntries(list.map((c) => [c.slug, c]))),
			() => {} // progress is a nice-to-have here
		);
	}
	loadProgress();

	/** Start a class over: lesson progress and checklist are cleared; Brand kamu and favorites stay. */
	let resetting = $state<string | null>(null);
	async function reset(slug: string) {
		resetting = slug;
		try {
			await api(`/courses/${slug}/progress/reset`, { body: {} });
			toast.success('Progres dihapus. Kelas siap diulang dari awal.');
			loadProgress();
			loadOwnedCourses(true);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Gagal menghapus progres.');
		} finally {
			resetting = null;
		}
	}

	const enrollments = $derived(auth.user?.enrollments ?? []);
	const active = (expiresAt: string | null) => !expiresAt || Date.parse(expiresAt) > Date.now();
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>Akses kelas</Card.Title>
		<Card.Description>Kelas yang bisa kamu buka dengan akun ini.</Card.Description>
	</Card.Header>
	<Card.Content>
		{#if enrollments.length === 0}
			<p class="text-muted-foreground text-sm">
				Belum ada akses kelas. <Button variant="link" class="h-auto p-0" href="/courses">Lihat katalog</Button>
			</p>
		{:else}
			<Item.Group class="gap-3">
				{#each enrollments as e (e.productId)}
					{@const p = progress[e.product.slug]}
					{@const ok = active(e.expiresAt)}
					<Item.Root variant="outline" class="flex-wrap">
						<Item.Content class="min-w-48">
							<Item.Title class="flex-wrap">
								{e.product.title}
								<Badge variant="secondary">Paket {tierName(e.tier)}</Badge>
								<Badge variant={ok ? 'outline' : 'destructive'}>{ok ? 'Aktif' : 'Berakhir'}</Badge>
							</Item.Title>
							<Item.Description>
								{e.expiresAt ? `${ok ? 'Berlaku sampai' : 'Berakhir'} ${date(e.expiresAt)}` : 'Akses selamanya, termasuk pembaruan materi'}
							</Item.Description>
							{#if p}
								<div class="flex max-w-sm items-center gap-3 pt-1">
									<Progress value={p.progressPercent} class="flex-1" aria-label="Progres {e.product.title}" />
									<span class="text-muted-foreground text-xs tabular-nums">{p.completedCount}/{p.lessonCount}</span>
								</div>
							{/if}
						</Item.Content>
						{#if ok}
							<Item.Actions class="flex-wrap">
								{#if p && p.completedCount > 0}
									<AlertDialog.Root>
										<AlertDialog.Trigger>
											{#snippet child({ props })}
												<Button {...props} size="sm" variant="ghost" disabled={resetting === e.product.slug}>
													{#if resetting === e.product.slug}<Spinner />{/if} Reset progres
												</Button>
											{/snippet}
										</AlertDialog.Trigger>
										<AlertDialog.Content>
											<AlertDialog.Header>
												<AlertDialog.Title>Mulai ulang {e.product.title}?</AlertDialog.Title>
												<AlertDialog.Description>
													Tanda selesai, posisi video, dan checklist kelas ini dihapus. Brand kamu dan prompt favorit
													tetap tersimpan.
												</AlertDialog.Description>
											</AlertDialog.Header>
											<AlertDialog.Footer>
												<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
												<AlertDialog.Action onclick={() => reset(e.product.slug)}>Reset progres</AlertDialog.Action>
											</AlertDialog.Footer>
										</AlertDialog.Content>
									</AlertDialog.Root>
								{/if}
								<Button size="sm" variant="outline" href="/learn/{e.product.slug}">Buka kelas</Button>
							</Item.Actions>
						{/if}
					</Item.Root>
				{/each}
			</Item.Group>
		{/if}
	</Card.Content>
</Card.Root>

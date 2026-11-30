<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CreditCardIcon from '@lucide/svelte/icons/credit-card';
	import MailIcon from '@lucide/svelte/icons/mail';
	import PlayIcon from '@lucide/svelte/icons/play';
	import { Button } from '$lib/components/ui/button/index.js';
	import AuthCard from '$lib/components/auth-card.svelte';

	/**
	 * There's no sign-up form: a framix account is created at checkout (first purchase) and the
	 * set-password link arrives by email. Old links to /register land here and are pointed to the catalog.
	 */
	const STEPS = [
		{ icon: CreditCardIcon, title: 'Pilih kelas & bayar', body: 'Pilih paket atau bundel, isi nama dan email saat checkout.' },
		{ icon: MailIcon, title: 'Cek email', body: 'Akunmu dibuat otomatis. Tautan untuk membuat password dikirim ke email itu.' },
		{ icon: PlayIcon, title: 'Langsung belajar', body: 'Masuk, dan kelas yang kamu beli sudah terbuka.' }
	];
</script>

<AuthCard title="Akun dibuat saat membeli" description="framix khusus pembeli kelas, jadi tidak ada pendaftaran terpisah.">
	<ol class="flex flex-col gap-4">
		{#each STEPS as s, i (s.title)}
			<li class="flex gap-3">
				<span
					class="grid size-9 shrink-0 place-items-center rounded-xl text-white"
					style="background:{['var(--primary)', 'var(--hot)', 'var(--bh-yellow)'][i]}; {i === 2 ? 'color:#141414' : ''}"
				>
					<s.icon class="size-4" />
				</span>
				<div>
					<p class="font-medium">{s.title}</p>
					<p class="text-muted-foreground text-sm leading-relaxed">{s.body}</p>
				</div>
			</li>
		{/each}
	</ol>
	<Button href="/courses" class="group/go mt-6 w-full">
		Lihat kelas <ArrowRightIcon class="transition-transform group-hover/go:translate-x-1" />
	</Button>

	{#snippet footer()}
		Sudah pernah membeli?
		<Button variant="link" class="h-auto p-0" href="/login">Masuk</Button>
	{/snippet}
</AuthCard>

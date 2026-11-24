<script lang="ts">
	import DownloadIcon from '@lucide/svelte/icons/download';
	import { toast } from 'svelte-sonner';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import * as RadioGroup from '$lib/components/ui/radio-group/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import * as ToggleGroup from '$lib/components/ui/toggle-group/index.js';
	import CopyButton from '$lib/components/copy-button.svelte';
	import ErrorAlert from '$lib/components/error-alert.svelte';
	import { api } from '$lib/api.js';
	import {
		brandMarkdown,
		CAPTION_FONTS,
		CAPTION_STYLES,
		COLOR_PRESETS,
		HEX,
		IMPRESSIONS,
		MAX_IMPRESSIONS,
		MAX_PICKS,
		MUSIC,
		SFX,
		TRANSITIONS
	} from '$lib/brand.js';
	import { dateTime } from '$lib/format.js';
	import type { BrandProfile } from '$lib/types.js';

	/**
	 * "Brand kamu": the member's own colors, fonts, captions, transitions and SFX for this class. Saved to
	 * their account; the gaya.md built from it goes in the project folder so the AI follows it every edit.
	 */
	let { slug }: { slug: string } = $props();

	type Form = Required<Omit<BrandProfile, 'colors'>> & { colors: { caption: string; accent: string; box: string } };
	const empty = (): Form => ({
		brandName: '',
		sells: '',
		audience: '',
		impressions: [],
		colors: { caption: '', accent: '', box: '' },
		captionFont: '',
		captionStyle: '',
		transitions: [],
		sfx: [],
		music: '',
		closingCta: '',
		avoid: ''
	});

	let form = $state<Form>(empty());
	let loaded = $state(false);
	let loadError = $state<unknown>(null);
	let updatedAt = $state<string | null>(null);

	$effect(() => {
		api<{ data: BrandProfile | null; updatedAt: string | null }>(`/courses/${slug}/brand`).then(
			(res) => {
				const d = res.data ?? {};
				const e = empty();
				form = {
					...e,
					...d,
					impressions: d.impressions ?? [],
					transitions: d.transitions ?? [],
					sfx: d.sfx ?? [],
					colors: { ...e.colors, ...d.colors }
				} as Form;
				updatedAt = res.updatedAt;
				loaded = true;
			},
			(err) => (loadError = err)
		);
	});

	const invalidColors = $derived(
		(['caption', 'accent', 'box'] as const).filter((k) => form.colors[k] && !HEX.test(form.colors[k]))
	);

	/** Only what's filled in, so the API (and gaya.md) never gets empty strings. */
	function payload(): BrandProfile {
		const t = (s: string) => s.trim() || undefined;
		const colors = Object.fromEntries(Object.entries(form.colors).filter(([, v]) => v.trim()).map(([k, v]) => [k, v.toUpperCase()]));
		return {
			brandName: t(form.brandName),
			sells: t(form.sells),
			audience: t(form.audience),
			impressions: form.impressions.length ? form.impressions : undefined,
			colors: Object.keys(colors).length ? colors : undefined,
			captionFont: t(form.captionFont),
			captionStyle: t(form.captionStyle),
			transitions: form.transitions.length ? form.transitions : undefined,
			sfx: form.sfx.length ? form.sfx : undefined,
			music: t(form.music),
			closingCta: t(form.closingCta),
			avoid: t(form.avoid)
		};
	}

	const markdown = $derived(brandMarkdown(payload()));

	let saving = $state(false);
	let saveError = $state<unknown>(null);
	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (invalidColors.length) return;
		saving = true;
		saveError = null;
		try {
			const res = await api<{ data: BrandProfile | null; updatedAt: string | null }>(`/courses/${slug}/brand`, {
				method: 'PUT',
				body: payload()
			});
			updatedAt = res.updatedAt;
			toast.success('Brand kamu tersimpan.');
		} catch (err) {
			saveError = err;
		} finally {
			saving = false;
		}
	}

	function downloadMarkdown() {
		const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }));
		Object.assign(document.createElement('a'), { href: url, download: 'gaya.md' }).click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
</script>

{#if loadError}
	<ErrorAlert error={loadError} />
{:else if !loaded}
	<Skeleton class="h-96 w-full" />
{:else}
	<div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
		<form novalidate onsubmit={save} class="flex flex-col gap-6">
			<p class="text-muted-foreground text-sm">
				Pilih warna, font, caption, transisi, dan SFX andalanmu. Hasilnya file <code>gaya.md</code>: taruh di folder
				kerja, AI membacanya di setiap video.
			</p>

			<Card.Root>
				<Card.Header><Card.Title>1. Brand kamu</Card.Title></Card.Header>
				<Card.Content>
					<Field.Group>
						<Field.Field>
							<Field.Label for="b-name">Nama brand/akun</Field.Label>
							<Input id="b-name" bind:value={form.brandName} maxlength={80} placeholder="@namaakun" />
						</Field.Field>
						<div class="grid gap-4 md:grid-cols-2">
							<Field.Field>
								<Field.Label for="b-sells">Jualan apa</Field.Label>
								<Input id="b-sells" bind:value={form.sells} maxlength={200} placeholder="Kopi susu literan" />
							</Field.Field>
							<Field.Field>
								<Field.Label for="b-aud">Penonton</Field.Label>
								<Input id="b-aud" bind:value={form.audience} maxlength={200} placeholder="Pekerja kantoran 20–35 tahun" />
							</Field.Field>
						</div>
						<Field.Field>
							<Field.Label>Kesan yang mau ditinggalkan</Field.Label>
							<ToggleGroup.Root
								type="multiple"
								variant="outline"
								size="sm"
								spacing={2}
								class="flex-wrap"
								aria-label="Kesan brand"
								bind:value={() => form.impressions, (v) => (form.impressions = v.slice(0, MAX_IMPRESSIONS))}
							>
								{#each IMPRESSIONS as imp (imp)}
									<ToggleGroup.Item
										value={imp}
										disabled={form.impressions.length >= MAX_IMPRESSIONS && !form.impressions.includes(imp)}
									>
										{imp}
									</ToggleGroup.Item>
								{/each}
							</ToggleGroup.Root>
							<Field.Description>Pilih maksimal {MAX_IMPRESSIONS}.</Field.Description>
						</Field.Field>
					</Field.Group>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>2. Warna</Card.Title>
					<Card.Description>Pilih contoh, lalu ubah sesukamu.</Card.Description>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					<div class="flex flex-wrap gap-2">
						{#each COLOR_PRESETS as p (p.name)}
							<Button
								variant="outline"
								size="sm"
								onclick={() => (form.colors = { caption: p.caption, accent: p.accent, box: p.box })}
							>
								<span class="flex -space-x-1" aria-hidden="true">
									{#each [p.box, p.accent, p.caption] as c (c)}
										<span class="ring-background size-3.5 rounded-full ring-2" style:background-color={c}></span>
									{/each}
								</span>
								{p.name}
							</Button>
						{/each}
					</div>
					<Field.Group class="grid gap-4 md:grid-cols-3">
						{#each [['caption', 'Teks caption'], ['accent', 'Aksen'], ['box', 'Kotak/latar']] as const as [key, label] (key)}
							{@const bad = invalidColors.includes(key)}
							<Field.Field data-invalid={bad || undefined}>
								<Field.Label for="b-{key}">{label}</Field.Label>
								<InputGroup.Root>
									<InputGroup.Addon>
										<input
											type="color"
											class="size-5 cursor-pointer rounded border-0 bg-transparent p-0"
											aria-label="Pilih {label}"
											value={HEX.test(form.colors[key]) ? form.colors[key] : '#000000'}
											oninput={(e) => (form.colors[key] = e.currentTarget.value.toUpperCase())}
										/>
									</InputGroup.Addon>
									<InputGroup.Input
										id="b-{key}"
										bind:value={form.colors[key]}
										placeholder="#RRGGBB"
										maxlength={7}
										class="uppercase"
										aria-invalid={bad || undefined}
									/>
								</InputGroup.Root>
								{#if bad}<Field.Error>Format warna #RRGGBB, mis. #F2B544.</Field.Error>{/if}
							</Field.Field>
						{/each}
					</Field.Group>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header><Card.Title>3. Font & caption</Card.Title></Card.Header>
				<Card.Content>
					<Field.Group>
						<Field.Field>
							<Field.Label for="b-font">Font caption</Field.Label>
							<Select.Root type="single" bind:value={form.captionFont}>
								<Select.Trigger id="b-font" class="w-full md:w-72">{form.captionFont || 'Pilih font'}</Select.Trigger>
								<Select.Content>
									{#each CAPTION_FONTS as f (f)}<Select.Item value={f} label={f} />{/each}
								</Select.Content>
							</Select.Root>
						</Field.Field>
						<Field.Set>
							<Field.Legend variant="label">Gaya caption</Field.Legend>
							<RadioGroup.Root bind:value={form.captionStyle} class="grid gap-2 md:grid-cols-2">
								{#each CAPTION_STYLES as s (s.value)}
									<Field.Label for="cs-{s.value}">
										<Field.Field orientation="horizontal">
											<RadioGroup.Item value={s.value} id="cs-{s.value}" aria-label={s.value} />
											<Field.Content>
												<Field.Title>{s.value}</Field.Title>
												<Field.Description>{s.hint}</Field.Description>
											</Field.Content>
										</Field.Field>
									</Field.Label>
								{/each}
							</RadioGroup.Root>
						</Field.Set>
					</Field.Group>
				</Card.Content>
			</Card.Root>

			{#snippet picks(
				list: { value: string; hint: string }[],
				get: () => string[],
				set: (v: string[]) => void,
				label: string
			)}
				<ToggleGroup.Root
					type="multiple"
					variant="outline"
					spacing={2}
					class="grid w-full grid-cols-1 sm:grid-cols-2"
					aria-label={label}
					bind:value={get, (v) => set(v.slice(0, MAX_PICKS))}
				>
					{#each list as o (o.value)}
						<ToggleGroup.Item value={o.value} class="h-auto justify-start py-2 text-left">
							<span class="flex flex-col items-start">
								<span class="font-medium">{o.value}</span>
								<span class="text-muted-foreground text-xs font-normal">{o.hint}</span>
							</span>
						</ToggleGroup.Item>
					{/each}
				</ToggleGroup.Root>
			{/snippet}

			<Card.Root>
				<Card.Header><Card.Title>4. Transisi</Card.Title></Card.Header>
				<Card.Content>
					{@render picks(TRANSITIONS, () => form.transitions, (v) => (form.transitions = v), 'Transisi')}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>5. SFX & musik</Card.Title>
					<Card.Description>SFX diambil dari folder sfx/ di proyekmu.</Card.Description>
				</Card.Header>
				<Card.Content>
					<Field.Group>
						{@render picks(SFX, () => form.sfx, (v) => (form.sfx = v), 'SFX andalan')}
						<Field.Field>
							<Field.Label>Musik latar</Field.Label>
							<ToggleGroup.Root
								type="single"
								variant="outline"
								size="sm"
								spacing={2}
								class="flex-wrap"
								aria-label="Musik latar"
								bind:value={() => form.music, (v) => (form.music = v ?? '')}
							>
								{#each MUSIC as m (m)}<ToggleGroup.Item value={m}>{m}</ToggleGroup.Item>{/each}
							</ToggleGroup.Root>
						</Field.Field>
					</Field.Group>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header><Card.Title>6. Penutup & larangan</Card.Title></Card.Header>
				<Card.Content>
					<Field.Group>
						<Field.Field>
							<Field.Label for="b-cta">Ajakan penutup</Field.Label>
							<Input id="b-cta" bind:value={form.closingCta} maxlength={120} placeholder="Cek link di bio" />
						</Field.Field>
						<Field.Field>
							<Field.Label for="b-avoid">Hindari</Field.Label>
							<Textarea
								id="b-avoid"
								bind:value={form.avoid}
								maxlength={200}
								rows={2}
								placeholder="Mis. emoji berlebihan, teks berjalan, musik dengan lirik"
							/>
							<Field.Description>Warna dan font di luar file ini otomatis dilarang.</Field.Description>
						</Field.Field>
					</Field.Group>
				</Card.Content>
			</Card.Root>

			<ErrorAlert error={saveError} />
			<div class="flex flex-wrap items-center gap-3">
				<Button type="submit" disabled={saving}>{#if saving}<Spinner />{/if} Simpan</Button>
				{#if updatedAt}<span class="text-muted-foreground text-sm">Tersimpan {dateTime(updatedAt)}</span>{/if}
			</div>
		</form>

		<Card.Root class="xl:sticky xl:top-20">
			<Card.Header>
				<Card.Title>gaya.md</Card.Title>
				<Card.Description>Simpan di folder kerja, lalu tulis "ikuti gaya.md" di prompt edit.</Card.Description>
			</Card.Header>
			<Card.Content>
				<pre class="bg-muted/60 max-h-[60vh] overflow-auto rounded-lg p-3 text-xs leading-relaxed whitespace-pre-wrap">{markdown}</pre>
			</Card.Content>
			<Card.Footer class="flex-wrap gap-2">
				<Button size="sm" onclick={downloadMarkdown}><DownloadIcon /> Unduh gaya.md</Button>
				<CopyButton value={markdown} />
			</Card.Footer>
		</Card.Root>
	</div>
{/if}

<script lang="ts">
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import CircleIcon from '@lucide/svelte/icons/circle';
	import CircleXIcon from '@lucide/svelte/icons/circle-x';
	import { passwordRules } from '$lib/password-policy.js';
	import { cn } from '$lib/utils.js';

	/** Live checklist of the backend password rules. `showErrors` turns unmet basic rules red (after a submit attempt). */
	let {
		password,
		owner = {},
		showErrors = false,
		id
	}: { password: string; owner?: { email?: string | null; name?: string | null }; showErrors?: boolean; id?: string } =
		$props();

	const rules = $derived(passwordRules(password, owner).filter((r) => r.basic || (password && !r.ok)));
</script>

<ul {id} class="grid gap-1 text-sm sm:grid-cols-2" aria-live="polite">
	{#each rules as rule (rule.label)}
		{@const failed = !rule.ok && (showErrors || !rule.basic)}
		<li
			class={cn(
				'flex items-center gap-1.5',
				rule.ok ? 'text-emerald-600 dark:text-emerald-400' : failed ? 'text-destructive' : 'text-muted-foreground',
				!rule.basic && 'sm:col-span-2'
			)}
		>
			{#if rule.ok}
				<CircleCheckIcon class="size-3.5 shrink-0" />
			{:else if failed}
				<CircleXIcon class="size-3.5 shrink-0" />
			{:else}
				<CircleIcon class="size-3.5 shrink-0" />
			{/if}
			<span>{rule.label}</span>
			<span class="sr-only">{rule.ok ? '(terpenuhi)' : '(belum terpenuhi)'}</span>
		</li>
	{/each}
</ul>

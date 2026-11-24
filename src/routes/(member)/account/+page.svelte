<script lang="ts">
	import AccessList from '$lib/components/account/access-list.svelte';
	import ChangePasswordForm from '$lib/components/account/change-password-form.svelte';
	import ProfileForm from '$lib/components/account/profile-form.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
</script>

<div class="flex flex-col gap-6">
	<PageHeader title="Profil & keamanan" description="Akses kelas, data diri, dan password akunmu." />
	<AccessList />
	<div class="grid items-start gap-6 xl:grid-cols-2">
		<ProfileForm />
		<ChangePasswordForm />
	</div>
</div>

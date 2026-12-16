<script lang="ts">
	import PostForm from '#lib/components/PostForm.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { t } from '#lib/t.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{t('status.edit')} · Hamkhooneh</title></svelte:head>

<div class="wrap page">
	<a class="link back" href="/p/{data.id}"><Icon name="arrow-left" size={18} />{t('status.h1')}</a>
	<h1>{t('status.edit')}</h1>
	<PostForm districts={data.districts} universities={data.universities} values={form?.values ?? data.values} errors={form?.errors ?? {}} closedWarn={form?.closedWarn ?? false} editing photoCount={data.photoCount} />
</div>

<style>
	.back {
		text-decoration: none;
	}
	h1 {
		margin: 4px 0 24px;
	}
</style>

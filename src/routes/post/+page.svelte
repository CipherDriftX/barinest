<script lang="ts">
	import PostForm from '#lib/components/PostForm.svelte';
	import { t } from '#lib/t.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{t('post.h1_room')} · Hamkhooneh</title></svelte:head>

<div class="wrap page">
	<h1>{t('post.h1_room')}</h1>
	<p class="lede">{t('post.lede')}</p>
	<PostForm districts={data.districts} universities={data.universities} values={form?.values ?? {}} errors={form?.errors ?? {}} closedWarn={form?.closedWarn ?? false} />
</div>

<style>
	h1 {
		margin-top: 8px;
	}
	.lede {
		margin: 6px 0 24px;
	}
</style>

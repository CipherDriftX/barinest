<script lang="ts">
	import PostForm from '#lib/components/PostForm.svelte';
	import { t } from '#lib/t.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<div class="wrap">
	<h1 class="h">{data.kind === 'team' ? t('post.h1_team') : t('post.h1_room')}</h1>
	{#key data.kind}
		<PostForm kind={data.kind as 'room' | 'team'} districts={data.districts} universities={data.universities} values={form?.values ?? { person_0_name: data.me.first_name, person_0_university: data.me.university ?? '' }} errors={form?.errors ?? {}} closedWarn={form?.closedWarn ?? false} />
	{/key}
</div>

<style>
	.h {
		padding: 14px 0 12px;
	}
</style>

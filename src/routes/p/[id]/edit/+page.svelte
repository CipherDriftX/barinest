<script lang="ts">
	import PostForm from '#lib/components/PostForm.svelte';
	import { t } from '#lib/t.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<div class="wrap">
	<h1 class="h">{t('status.edit')}</h1>
	<PostForm kind={data.kind} districts={data.districts} universities={data.universities} values={form?.values ?? data.values} errors={form?.errors ?? {}} closedWarn={form?.closedWarn ?? false} editing photoCount={data.photoCount} />
</div>

<style>
	.h {
		padding: 14px 0 12px;
	}
</style>

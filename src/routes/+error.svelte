<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import { t } from '#lib/t.ts';
	const what = $derived(page.error?.message);
</script>

<div class="wrap stack page">
	{#if page.status === 404 && what === 'listing'}
		<h1>{t('listing.removed_h')}</h1>
		<p>{t('listing.no_similar')}</p>
		<a class="btn primary block" href="/find">{t('requests.find')}</a>
		<a class="btn secondary block" href="/alerts"><Icon name="bell" size={18} />{t('find.empty_alerts')}</a>
	{:else if page.status === 404 && what === 'match'}
		<h1>{t('match.not_found')}</h1>
		<a class="btn primary block" href="/requests">{t('requests.h1')}</a>
	{:else if page.status === 403}
		<h1>{t('ops.forbidden')}</h1>
		<a class="btn primary block" href="/">Hamkhooneh</a>
	{:else}
		<h1>{page.status === 404 ? t('request.err_not_found') : t('common.error_generic')}</h1>
		<a class="btn primary block" href="/find">{t('requests.find')}</a>
		<a class="link" href="/">Hamkhooneh</a>
	{/if}
</div>

<style>
	.page {
		padding-top: 28px;
		--gap: 14px;
	}
</style>

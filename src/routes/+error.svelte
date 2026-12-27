<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import { t } from '#lib/t.ts';
	const what = $derived(page.error?.message);
</script>

<!-- Every error says what happened in one line and offers one way back (D4). -->
<div class="wrap page err-page">
	<span class="ill"><Icon name={page.status === 404 ? 'search' : 'alert-triangle'} size={28} /></span>
	{#if page.status === 404 && what === 'listing'}
		<h1>{t('listing.removed_h')}</h1>
		<p class="muted">{t('error.listing_body')}</p>
		<a class="btn primary block" href="/">{t('room.other_rooms')}</a>
	{:else if page.status === 404 && (what === 'match' || what === 'chat')}
		<h1>{t(what === 'chat' ? 'chat.not_found' : 'match.not_found')}</h1>
		<a class="btn primary block" href="/messages">{t('chat.h1')}</a>
	{:else if page.status === 403}
		<h1>{t('ops.forbidden')}</h1>
		<a class="btn primary block" href="/">{t('room.other_rooms')}</a>
	{:else}
		<h1>{page.status === 404 ? t('request.err_not_found') : t('common.error_generic')}</h1>
		<a class="btn primary block" href="/">{t('room.other_rooms')}</a>
	{/if}
</div>

<style>
	.err-page {
		display: grid;
		gap: 14px;
		justify-items: start;
		padding-top: 40px;
	}
	.ill {
		width: 56px;
		height: 56px;
		border-radius: 50%;
		background: var(--bg-2);
		display: grid;
		place-items: center;
	}
</style>

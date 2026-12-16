<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { page } from '$app/state';
	import { t } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<div class="wrap stack page">
	{#if form?.sent}
		<h1>{t('report.sent_h')}</h1>
		<p>{t('report.sent_body')}</p>
		<p class="notice bad"><Icon name="alert-triangle" />{t('report.danger')}</p>
		{#if !form.noted}
			<form method="POST" action="?/note&{page.url.searchParams}" class="stack">
				<input type="hidden" name="id" value={form.sent} />
				<div class="field"><label for="note">{t('report.note')} <span class="muted">({t('common.optional')})</span></label><textarea id="note" name="note" maxlength="500"></textarea></div>
				<button class="btn secondary block">{t('report.note_send')}</button>
			</form>
		{:else}
			<p class="stamp"><Icon name="check" size={16} />{t('me.saved')}</p>
		{/if}
		<a class="link" href="/safety">{t('safety.h1')}</a>
	{:else if !data.ok}
		<h1>{t('report.h1')}</h1>
		<p>{t('request.err_not_found')}</p>
		<a class="btn primary block" href="/find">{t('requests.find')}</a>
	{:else}
		<h1>{t('report.why')}</h1>
		<form method="POST" action="?/send&{page.url.searchParams}" class="reasons">
			{#each data.reasons as r (r)}
				<button class="btn secondary block reason" name="reason" value={r}>{t(`report.reason.${r}` as Key)}</button>
			{/each}
		</form>
		<p class="muted small">{t('report.danger')}</p>
	{/if}
</div>

<style>
	.page {
		padding-top: 16px;
		--gap: 16px;
	}
	.reasons {
		display: grid;
		gap: 8px;
	}
	.reason {
		justify-content: flex-start;
		text-align: left;
	}
</style>

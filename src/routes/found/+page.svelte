<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import { t } from '#lib/t.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	const share = $derived(`${t('found.share_text')} ${data.origin}`);
</script>

<div class="wrap stack page">
	{#if form?.done}
		<span class="stamp"><Icon name="home" size={16} />{t('found.h1')}</span>
		<h1>{t('found.thanks_h')}</h1>
		<p>{t('found.thanks_body')}</p>
		<a class="btn primary block" href="https://wa.me/?text={encodeURIComponent(share)}" target="_blank" rel="noopener"><Icon name="whatsapp" size={18} />{t('common.share_whatsapp')}</a>
		<CopyButton text={share} label={t('common.copy_link')} cls="btn secondary block" />
	{:else}
		<h1>{t('found.h1')}</h1>
		<form method="POST" class="stack">
			<fieldset class="field">
				<legend>{t('found.who')}</legend>
				<div class="choices">
					{#each data.options as o, i (o.request_id)}
						<label class="choice"><input type="radio" name="pick" value={o.request_id} checked={i === 0} />{o.name}</label>
					{/each}
					<label class="choice"><input type="radio" name="pick" value="elsewhere" checked={data.options.length === 0} />{t('found.elsewhere')}</label>
				</div>
			</fieldset>
			<div class="field">
				<label for="lease_end">{t('found.lease_end')} <span class="muted">({t('common.optional')})</span></label>
				<input id="lease_end" name="lease_end" type="month" />
				<span class="hint">{t('found.lease_hint')}</span>
			</div>
			<button class="btn primary block">{t('found.submit')}</button>
		</form>
	{/if}
</div>

<style>
	.page {
		padding-top: 16px;
		--gap: 16px;
	}
	input[type='month'] {
		width: 100%;
		min-height: 48px;
		padding: 11px 13px;
		border-radius: var(--r-s);
		border: 1.5px solid var(--line-strong);
		background: var(--card);
	}
</style>

<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import FilterSummary from '#lib/components/FilterSummary.svelte';
	import { t } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	let channel = $state(data.channels[0] ?? 'whatsapp');
</script>

<div class="wrap stack page">
	<h1>{t('alerts.h1')}</h1>
	<p class="muted">{t('alerts.lead')}</p>
	{#if data.justSaved}<p class="notice ok" role="status"><Icon name="check" />{t('alerts.saved')}</p>{/if}

	{#if data.pending}
		{#if data.channels.length === 0}
			<p class="notice">{t('alerts.no_channel')}</p>
		{:else}
			<form method="POST" action="?/save" class="card stack">
				<p><FilterSummary f={data.pending} /></p>
				<input type="hidden" name="query" value={data.query} />
				<fieldset class="field">
					<legend>{t('alerts.channel')}</legend>
					<div class="seg">
						{#each data.channels as c (c)}<label class="choice"><input type="radio" name="channel" value={c} bind:group={channel} />{t(`alerts.ch.${c}` as Key)}</label>{/each}
					</div>
				</fieldset>
				{#if channel === 'email'}
					<div class="field"><label for="email">{t('alerts.ch.email')}</label><input id="email" name="email" type="email" autocomplete="email" required aria-invalid={form?.error === 'email'} /></div>
				{/if}
				<button class="btn primary block"><Icon name="bell" size={20} />{t('alerts.save')}</button>
			</form>
		{/if}
	{/if}

	<section class="stack">
		<h2>{t('alerts.list')}</h2>
		{#if data.saved.length === 0}
			<p class="muted">{t('alerts.none')}</p>
			<a class="btn secondary block" href="/find">{t('requests.find')}</a>
		{:else}
			<ul class="list">
				{#each data.saved as s (s.id)}
					<li class="card row between">
						<span><FilterSummary f={s.filters} /><br /><span class="muted small">{t(`alerts.ch.${s.channel}` as Key)}</span></span>
						<form method="POST" action="?/delete"><input type="hidden" name="id" value={s.id} /><button class="link">{t('alerts.delete')}</button></form>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

<style>
	.page {
		padding-top: 14px;
		--gap: 14px;
	}
	.list {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 10px;
	}
	.between {
		justify-content: space-between;
		flex-wrap: nowrap;
	}
</style>

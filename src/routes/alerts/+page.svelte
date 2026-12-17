<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import { t, money } from '#lib/t.ts';
	import type { PageProps } from './$types';
	type F = { kind?: string; budget?: number; university?: string; district?: string; ikamet_ready?: boolean; women_only?: boolean };
	let { data, form }: PageProps = $props();
	function summary(f: F): string {
		const parts = [
			f.kind === 'team' ? t('kind.team') : null,
			f.university ?? f.district ?? null,
			f.budget ? t('rooms.max_n', { n: money(f.budget) }) : null,
			f.women_only ? t('rooms.women') : null,
			f.ikamet_ready ? t('rooms.ikamet') : null
		].filter(Boolean);
		return parts.length ? parts.join(' · ') : t('alerts.any');
	}
</script>

<svelte:head><title>{t('alerts.h1')} · BARINEST</title></svelte:head>

<div class="wrap stack page">
	<h1>{t('alerts.h1')}</h1>
	<p class="muted">{t('alerts.lead')}</p>
	{#if data.justSaved}<p class="notice ok" role="status"><Icon name="check" size={18} />{t('alerts.saved')}</p>{/if}

	{#if !data.ready}
		<p class="notice">{t('alerts.no_channel')}</p>
	{:else if !data.email}
		<p class="notice">{t('alerts.need_google')}</p>
	{:else if data.pending}
		<form method="POST" action="?/save" class="card stack" data-testid="alert-form">
			<p><strong>{summary(data.pending)}</strong></p>
			<p class="muted small">{t('alerts.to', { email: data.email })}</p>
			<input type="hidden" name="query" value={data.query} />
			{#if form?.error === 'limit'}<p class="notice bad" role="alert">{t('alerts.limit')}</p>{/if}
			<button class="btn primary block"><Icon name="bell" size={20} />{t('alerts.save')}</button>
		</form>
	{/if}

	<section class="stack">
		<h2>{t('alerts.list')}</h2>
		{#if data.saved.length === 0}
			<p class="muted">{t('alerts.none')}</p>
			<a class="btn secondary block" href="/">{t('claim.home')}</a>
		{:else}
			<ul class="list">
				{#each data.saved as s (s.id)}
					<li class="card row between" data-testid="saved-alert">
						<span>{summary(s.filters)}<br /><span class="muted small">{s.to_addr}</span></span>
						<form method="POST" action="?/delete" use:enhance><input type="hidden" name="id" value={s.id} /><button class="link">{t('alerts.delete')}</button></form>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

<style>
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
		gap: 12px;
	}
</style>

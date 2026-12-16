<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import ListingCard from '#lib/components/ListingCard.svelte';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import { t, money, date } from '#lib/t.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	const f = $derived(data.filters);
	const near = $derived(f.university ? 'u:' + f.university : f.district ? 'd:' + f.district : '');
	const seekerPost = $derived(
		t('find.seeker_post', {
			near: f.university || f.district ? t('find.seeker_near', { place: (f.university ?? f.district)! }) : '',
			budget: f.budget ? money(f.budget) : '…',
			from: f.move_by ? t('find.seeker_from', { date: date(f.move_by) }) : ''
		}) + `\n${data.origin}/find?${data.query}`
	);
	let open = $state(false);
</script>

<div class="wrap">
	<h1 class="h">{t('find.h1')}</h1>

	<form method="GET" class="filters" data-sveltekit-keepfocus>
		<div class="seg kinds">
			<label class="choice"><input type="radio" name="kind" value="room" checked={f.kind !== 'team'} />{t('find.kind_room')}</label>
			<label class="choice"><input type="radio" name="kind" value="team" checked={f.kind === 'team'} />{t('find.kind_team')}</label>
		</div>
		<div class="two">
			<div class="field">
				<label for="budget">{t('find.budget')}</label>
				<input id="budget" name="budget" type="number" inputmode="numeric" min="0" step="500" value={f.budget ?? ''} />
			</div>
			<div class="field">
				<label for="near">{t('find.near')}</label>
				<select id="near" name="near" value={near}>
					<option value="">{t('find.near_any')}</option>
					<optgroup label={t('find.universities')}>{#each data.universities as u (u)}<option value="u:{u}">{u}</option>{/each}</optgroup>
					<optgroup label={t('find.districts')}>{#each data.districts as d (d)}<option value="d:{d}">{d}</option>{/each}</optgroup>
				</select>
			</div>
		</div>
		<details bind:open>
			<summary class="link"><Icon name="plus" size={18} />{t('find.filters')}</summary>
			<div class="more stack">
				<div class="field">
					<label for="move_by">{t('find.move_by')}</label>
					<input id="move_by" name="move_by" type="date" value={f.move_by ?? ''} />
				</div>
				<label class="choice"><input type="checkbox" name="ikamet" value="1" checked={f.ikamet_ready} />{t('find.ikamet_ready')}</label>
				<label class="choice"><input type="checkbox" name="women" value="1" checked={f.women_only} />{t('find.women_only')}</label>
			</div>
		</details>
		<button class="btn secondary block">{t('find.apply')}</button>
	</form>

	{#if data.fits.length}
		<p class="count num" aria-live="polite">{data.fits.length === 1 ? t('find.count_one') : t('find.count', { n: data.fits.length })}</p>
		<div class="grid">
			{#each data.fits as l (l.id)}<ListingCard {l} fit={l.fit} />{/each}
		</div>
		<a class="link" href="/alerts?{data.query}"><Icon name="bell" size={18} />{t('find.empty_alerts')}</a>
	{:else}
		<section class="empty stack" aria-live="polite">
			<h2>{f.kind === 'team' ? t('find.empty_team_h') : t('find.empty_h')}</h2>
			<p class="muted">{data.total === 0 ? t('find.empty_none_at_all') : t('find.empty_body')}</p>
			<a class="btn primary block" href="/alerts?{data.query}"><Icon name="bell" size={20} />{t('find.empty_alerts')}</a>
			<p class="hint">{t('find.empty_alerts_sub')}</p>
			<div class="card share stack">
				<h3>{t('find.empty_share')}</h3>
				<p class="hint">{t('find.empty_share_sub')}</p>
				<pre class="text">{seekerPost}</pre>
				<div class="row">
					<CopyButton text={seekerPost} />
					<a class="btn secondary" href="https://wa.me/?text={encodeURIComponent(seekerPost)}" target="_blank" rel="noopener"><Icon name="whatsapp" size={18} />{t('common.share_whatsapp')}</a>
				</div>
			</div>
			{#if data.near.length}
				<h3>{t('find.empty_near')}</h3>
				<div class="grid">{#each data.near as l (l.id)}<ListingCard {l} misses={l.misses} />{/each}</div>
			{/if}
		</section>
	{/if}
</div>

<style>
	.h {
		padding: 14px 0 12px;
	}
	.filters {
		display: grid;
		gap: 10px;
		padding: 14px;
		background: var(--card);
		border: 1px solid var(--line);
		border-radius: var(--r-l);
		margin-bottom: 16px;
	}
	.two {
		display: grid;
		grid-template-columns: 1fr 1.4fr;
		gap: 10px;
	}
	.more {
		--gap: 8px;
		padding-top: 6px;
	}
	.count {
		font-weight: 700;
		margin-bottom: 10px;
	}
	.grid {
		display: grid;
		gap: 14px;
	}
	.empty {
		--gap: 12px;
		padding-top: 6px;
	}
	.text {
		margin: 0;
		white-space: pre-wrap;
		word-break: break-word;
		font: 500 0.95rem/1.5 var(--body);
		padding: 12px;
		background: var(--paper);
		border-radius: var(--r-m);
	}
	.share {
		--gap: 10px;
	}
</style>

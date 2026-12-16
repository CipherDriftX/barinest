<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import ListingCard from '#lib/components/ListingCard.svelte';
	import { t, money } from '#lib/t.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	const f = $derived(data.filters);
	let sheet: HTMLDialogElement | undefined = $state();
	const open = () => sheet?.showModal();
</script>

<svelte:head>
	<title>{t('meta.title')}</title>
	<meta property="og:title" content={t('meta.title')} />
	<meta property="og:description" content={t('meta.description')} />
</svelte:head>

<div class="wrap wide page">
	<div class="intro">
		<h1>{t('rooms.h1')}</h1>
		<p class="lede">{t('rooms.lede')}</p>
	</div>

	{#if data.total > 0}
		<div class="chips" role="group" aria-label={t('rooms.filters')}>
			<button type="button" class="fchip" class:on={data.active > 0} onclick={open} aria-haspopup="dialog">
				<Icon name="adjustments-horizontal" size={16} />{t('rooms.filters')}{#if data.active}<span class="n num">{data.active}</span>{/if}
			</button>
			<button type="button" class="fchip" class:on={f.district} onclick={open} aria-haspopup="dialog">
				<Icon name="map-pin" size={16} />{f.district ?? t('rooms.area_any')}<Icon name="chevron-down" size={16} />
			</button>
			<button type="button" class="fchip" class:on={f.budget} onclick={open} aria-haspopup="dialog">
				{f.budget ? t('rooms.max_n', { n: money(f.budget) }) : t('rooms.max')}<Icon name="chevron-down" size={16} />
			</button>
		</div>
	{/if}

	{#if data.fits.length}
		<p class="count muted small" aria-live="polite">{data.fits.length === 1 ? t('rooms.count_one') : t('rooms.count', { n: data.fits.length })}</p>
		<ul class="list">
			{#each data.fits as l, i (l.id)}<li><ListingCard {l} eager={i === 0} /></li>{/each}
		</ul>
	{:else if data.total === 0}
		<div class="empty">
			<span class="ill"><Icon name="home" size={32} /></span>
			<h2>{t('rooms.none_h')}</h2>
			<p class="muted">{t('rooms.none_body')}</p>
			<a class="btn primary block" href="/post">{t('rooms.post')}</a>
			<a class="link" href="/ikamet">{t('rooms.guide')}</a>
		</div>
	{:else}
		<div class="empty">
			<h2>{t('rooms.nofit_h')}</h2>
			<a class="btn block" href="/">{t('rooms.clear')}</a>
		</div>
		{#if data.near.length}
			<h2 class="near-h">{t('rooms.nofit_body')}</h2>
			<ul class="list">
				{#each data.near as l (l.id)}<li><ListingCard {l} misses={l.misses} /></li>{/each}
			</ul>
		{/if}
	{/if}
</div>

<dialog class="sheet" id="filters" bind:this={sheet} aria-labelledby="filters-h">
	<form method="GET" action="/" class="sheet-body">
		<div class="sheet-top">
			<h2 id="filters-h">{t('rooms.filters')}</h2>
			<button type="button" class="x" onclick={() => sheet?.close()} aria-label={t('common.close')}><Icon name="x" size={22} /></button>
		</div>
		<div class="field">
			<label for="f-area">{t('rooms.area')}</label>
			<select id="f-area" name="near" value={f.district ? 'd:' + f.district : ''}>
				<option value="">{t('rooms.area_any')}</option>
				{#each data.districts as d (d)}<option value={'d:' + d}>{d}</option>{/each}
			</select>
		</div>
		<div class="field">
			<label for="f-budget">{t('rooms.max_label')}</label>
			<input id="f-budget" name="budget" type="number" inputmode="numeric" min="0" step="500" value={f.budget ?? ''} />
		</div>
		<ul class="rows">
			<li>
				<label class="switch">
					<span>{t('rooms.ikamet')}<small>{t('rooms.ikamet_sub')}</small></span>
					<input type="checkbox" name="ikamet" value="1" checked={Boolean(f.ikamet_ready)} />
				</label>
			</li>
			<li>
				<label class="switch">
					<span>{t('rooms.women')}<small>{t('rooms.women_sub')}</small></span>
					<input type="checkbox" name="women" value="1" checked={Boolean(f.women_only)} />
				</label>
			</li>
		</ul>
		<div class="sheet-actions">
			<a class="link" href="/">{t('rooms.clear')}</a>
			<button class="btn primary">{t('rooms.show')}</button>
		</div>
	</form>
</dialog>

<style>
	h1 {
		margin-top: 8px;
	}
	.lede {
		margin-top: 6px;
	}
	.chips {
		display: flex;
		gap: 8px;
		margin: 16px calc(-1 * var(--gutter)) 0;
		padding: 0 var(--gutter) 2px;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.fchip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px;
		border-radius: 999px;
		border: 1px solid var(--field);
		background: var(--bg);
		font-size: 0.9375rem;
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
	}
	.fchip.on {
		border-color: var(--ink);
		box-shadow: inset 0 0 0 1px var(--ink);
	}
	.fchip .n {
		background: var(--ink);
		color: var(--bg);
		border-radius: 999px;
		min-width: 20px;
		height: 20px;
		font-size: 0.75rem;
		display: inline-grid;
		place-items: center;
		padding: 0 6px;
	}
	.count {
		margin-top: 16px;
	}
	.list {
		list-style: none;
		margin: 12px 0 0;
		padding: 0;
		display: grid;
		gap: 28px;
	}
	@media (min-width: 640px) {
		.list {
			grid-template-columns: repeat(2, 1fr);
			gap: 36px 24px;
		}
	}
	@media (min-width: 900px) {
		.intro {
			max-width: 680px;
		}
		.lede {
			font-size: 1.0625rem;
		}
		.chips {
			margin: 24px 0 0;
			padding: 0;
		}
		.count {
			margin-top: 24px;
		}
		.empty {
			max-width: 440px;
		}
	}
	@media (min-width: 1100px) {
		.list {
			grid-template-columns: repeat(3, 1fr);
		}
	}
	.empty {
		margin-top: 32px;
		display: grid;
		gap: 12px;
		justify-items: start;
	}
	.empty .ill {
		width: 56px;
		height: 56px;
		border-radius: 50%;
		background: var(--bg-2);
		display: grid;
		place-items: center;
	}
	.near-h {
		margin-top: 32px;
		font-size: 1.0625rem;
	}
	.sheet-body {
		padding: 8px var(--gutter) calc(16px + env(safe-area-inset-bottom));
		display: grid;
		gap: 16px;
	}
	.sheet-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 48px;
		border-bottom: 1px solid var(--line);
		margin: 0 calc(-1 * var(--gutter));
		padding: 0 var(--gutter);
	}
	.x {
		background: none;
		border: 0;
		min-width: 44px;
		min-height: 44px;
		display: grid;
		place-items: center;
		cursor: pointer;
		margin-right: -10px;
	}
	.sheet-actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		border-top: 1px solid var(--line);
		margin: 0 calc(-1 * var(--gutter));
		padding: 12px var(--gutter) 0;
	}
	.sheet-actions .btn {
		flex: 1;
		max-width: 220px;
	}
</style>

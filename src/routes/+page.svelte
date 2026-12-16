<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import ListingCard from '#lib/components/ListingCard.svelte';
	import { page } from '$app/state';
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
	<meta property="og:site_name" content="BARINEST" />
	<meta property="og:image" content="{page.url.origin}/og-default.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<div class="wrap wide page">
	<section class="hero">
		<div class="intro">
			<h1 class="rise">{t('rooms.h1')}</h1>
			<p class="lede rise d1">{t('rooms.lede')}</p>
			{#if data.total > 0}
				<dl class="stats rise d2">
					<div><dt>{t('stats.rooms')}</dt><dd class="num">{data.total}</dd></div>
					<div><dt>{t('stats.ikamet')}</dt><dd class="num">{data.summary.ikamet}</dd></div>
					<div><dt>{t('stats.women')}</dt><dd class="num">{data.summary.women}</dd></div>
				</dl>
			{/if}
		</div>
		<!-- Desktop only: phones get a 1 px blank, so the photo never costs mobile data. -->
		<picture class="hero-ph rise d3">
			<source media="(max-width: 899px)" srcset="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" />
			<source srcset="/img/istanbul-skyline-800.webp 800w, /img/istanbul-skyline-1400.webp 1400w" sizes="520px" />
			<img src="/img/istanbul-skyline-800.webp" alt={t('img.skyline')} width="800" height="561" fetchpriority="low" />
		</picture>
	</section>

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

	<div class="layout">
	{#if data.total > 0}
		<aside class="rail" aria-label={t('rooms.filters')}>
			<form method="GET" action="/" class="rail-form">
				<h2>{t('rooms.filters')}</h2>
				{@render fields('r')}
				<button class="btn primary block">{t('rooms.show')}</button>
				{#if data.active}<a class="link" href="/">{t('rooms.clear')}</a>{/if}
			</form>
			<section class="how" aria-labelledby="how-h">
				<h2 id="how-h">{t('how.h')}</h2>
				<ol>
					<li><span class="n">1</span>{t('how.1')}</li>
					<li><span class="n">2</span>{t('how.2')}</li>
					<li><span class="n">3</span>{t('how.3')}</li>
				</ol>
				<a class="link" href="/ikamet">{t('rooms.guide')}</a>
			</section>
		</aside>
	{/if}
	<div class="results">
	{#if data.fits.length}
		<p class="count" class:plain={data.active === 0} aria-live="polite">
			{#if data.active === 0}{t('rooms.summary', { n: data.total, ik: data.summary.ikamet, w: data.summary.women })}{:else}{data.fits.length === 1 ? t('rooms.count_one') : t('rooms.count', { n: data.fits.length })}{/if}
		</p>
		<ul class="list">
			{#each data.fits as l, i (l.id)}<li><ListingCard {l} eager={i === 0} /></li>{/each}
		</ul>
	{:else if data.total === 0}
		<div class="empty">
			<img class="ill-img" src="/img/empty-home.svg" alt="" width="160" height="120" />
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
	</div>
</div>

{#snippet fields(p: string)}
	<div class="field">
		<label for="{p}-area">{t('rooms.area')}</label>
		<select id="{p}-area" name="near" value={f.district ? 'd:' + f.district : ''}>
			<option value="">{t('rooms.area_any')}</option>
			{#each data.districts as d (d)}<option value={'d:' + d}>{d}</option>{/each}
		</select>
	</div>
	<div class="field">
		<label for="{p}-budget">{t('rooms.max_label')}</label>
		<input id="{p}-budget" name="budget" type="number" inputmode="numeric" min="0" step="500" value={f.budget ?? ''} />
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
{/snippet}

<dialog class="sheet" id="filters" bind:this={sheet} aria-labelledby="filters-h">
	<form method="GET" action="/" class="sheet-body">
		<div class="sheet-top">
			<h2 id="filters-h">{t('rooms.filters')}</h2>
			<button type="button" class="x" onclick={() => sheet?.close()} aria-label={t('common.close')}><Icon name="x" size={22} /></button>
		</div>
		{@render fields('f')}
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
		font-size: 0.9375rem;
		font-weight: 600;
	}
	.rail {
		display: none;
	}
	.hero-ph,
	.stats {
		display: none;
	}
	.ill-img {
		width: 160px;
		height: auto;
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
		.hero {
			display: grid;
			grid-template-columns: minmax(0, 1fr) 520px;
			gap: 56px;
			align-items: center;
		}
		.intro {
			max-width: 600px;
		}
		.hero h1 {
			font-size: 2.5rem;
			letter-spacing: -0.02em;
			line-height: 1.1;
		}
		.stats {
			display: flex;
			gap: 40px;
			margin: 28px 0 0;
		}
		.stats dt {
			font-size: 0.8125rem;
			color: var(--ink-2);
			order: 2;
		}
		.stats div {
			display: flex;
			flex-direction: column;
		}
		.stats dd {
			margin: 0;
			font-size: 2rem;
			font-weight: 700;
			letter-spacing: -0.02em;
			color: var(--accent);
		}
		.hero-ph {
			display: block;
		}
		.hero-ph img {
			width: 100%;
			height: 300px;
			object-fit: cover;
			border-radius: 16px;
			background: var(--bg-2);
		}
		.count.plain {
			display: none;
		}
		.lede {
			font-size: 1.0625rem;
		}
		.chips {
			margin: 24px 0 0;
			padding: 0;
		}
		.count {
			margin-top: 0;
		}
		.chips {
			display: none;
		}
		.layout {
			display: grid;
			grid-template-columns: 288px minmax(0, 1fr);
			gap: 40px;
			align-items: start;
			margin-top: 32px;
		}
		.rail {
			display: block;
			position: sticky;
			top: 104px;
		}
		.rail-form {
			display: grid;
			gap: 16px;
			padding: 20px;
			border: 1px solid var(--line);
			border-radius: var(--r-photo);
			background: var(--bg);
		}
		.rail-form h2 {
			font-size: 1rem;
		}
		.how {
			margin-top: 16px;
			padding: 20px;
			border-radius: var(--r-photo);
			background: var(--bg-2);
		}
		.how h2 {
			font-size: 1rem;
			margin-bottom: 12px;
		}
		.how ol {
			list-style: none;
			margin: 0 0 6px;
			padding: 0;
			display: grid;
			gap: 10px;
		}
		.how li {
			display: grid;
			grid-template-columns: 24px 1fr;
			gap: 10px;
			font-size: 0.9375rem;
			line-height: 1.4;
		}
		.how .n {
			width: 24px;
			height: 24px;
			border-radius: 50%;
			background: var(--accent);
			color: var(--on-accent);
			display: grid;
			place-items: center;
			font-size: 0.75rem;
			font-weight: 700;
		}
		.rail-form .rows {
			border-top: 1px solid var(--line);
		}
		.rail-form .switch {
			font-size: 0.9375rem;
			align-items: flex-start;
			padding: 10px 0;
		}
		.rail-form .switch input {
			margin-top: 2px;
		}
		.empty {
			max-width: 440px;
		}
	}
	@media (min-width: 1180px) {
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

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
	const team = $derived(data.kind === 'team');
	const home = $derived(team ? '/?kind=team' : '/');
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

<!-- The page is a stack of full-width bands: hero, the list, then what a first visit needs to
     trust it (how it works, the ikamet answer, team-ups, safety). Every word is the product's own. -->
<div class="band hero-band">
<div class="wrap wide">
	<section class="hero">
		<div class="intro">
			<h1 class="rise">{t('rooms.h1')}</h1>
			<p class="lede rise d1">{t('rooms.lede')}</p>
		</div>
		<!-- Desktop only: the product at work, drawn, not a postcard. -->
		<div class="scene" aria-hidden="true">
			<div class="sc-req">
				<p class="sc-k">{t('scene.req')}</p>
				<p class="sc-msg">{t('scene.msg')}</p>
				<p class="sc-lock"><Icon name="lock" size={14} />{t('scene.lock')}</p>
			</div>
			<div class="sc-card">
				<span class="sc-ph"><img src="/logo/mark.svg" alt="" width="56" height="56" /></span>
				<p class="sc-price">12,000 TL<span>{t('rooms.month')}</span></p>
				<p class="sc-where">Altunizade, Üsküdar</p>
				<span class="chip ok"><Icon name="check" size={14} />{t('chip.lease')}</span>
			</div>
			<p class="sc-match"><Icon name="message-circle" size={18} />{t('scene.match')}</p>
		</div>
	</section>
</div>
</div>

<div class="wrap wide page list-band">

	<nav class="kinds" aria-label={t('find.h1')}>
		<a href="/" class:on={!team} aria-current={!team ? 'page' : undefined} data-sveltekit-noscroll>{t('rooms.tab_rooms')}{#if team && data.otherTotal}<span class="kn num">{data.otherTotal}</span>{/if}</a>
		<a href="/?kind=team" class:on={team} aria-current={team ? 'page' : undefined} data-sveltekit-noscroll data-testid="tab-teams">{t('rooms.tab_teams')}{#if !team && data.otherTotal}<span class="kn num">{data.otherTotal}</span>{/if}</a>
	</nav>

	{#if data.total > 0}
		<div class="chips" role="group" aria-label={t('rooms.filters')}>
			<button type="button" class="fchip" class:on={data.active > 0} onclick={open} aria-haspopup="dialog">
				<Icon name="adjustments-horizontal" size={16} />{t('rooms.filters')}{#if data.active}<span class="n num">{data.active}</span>{/if}
			</button>
			<button type="button" class="fchip" class:on={f.district} onclick={open} aria-haspopup="dialog">
				<Icon name="map-pin" size={16} />{f.district ?? t('rooms.area')}<Icon name="chevron-down" size={16} />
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
				<button class="btn primary block">{team ? t('teams.show') : t('rooms.show')}</button>
				{#if data.active}<a class="link" href={home}>{t('rooms.clear')}</a>{/if}
			</form>
		</aside>
	{/if}
	<div class="results">
	{#if data.fits.length}
		<p class="count" aria-live="polite">
			{#if team}{data.fits.length === 1 ? t('teams.count_one') : t('teams.count', { n: data.fits.length })}{:else if data.active === 0}{t('rooms.summary', { n: data.total, ik: data.summary.ikamet, w: data.summary.women })}{:else}{data.fits.length === 1 ? t('rooms.count_one') : t('rooms.count', { n: data.fits.length })}{/if}
		</p>
		<ul class="list">
			{#each data.fits as l, i (l.id)}<li><ListingCard {l} eager={i === 0} /></li>{/each}
		</ul>
	{:else if data.total === 0 && team}
		<!-- No team-ups yet: say what one is and how to start one. -->
		<div class="start">
			<section class="sc">
				<span class="sc-ic"><Icon name="users" size={26} /></span>
				<div>
					<h2>{t('teams.empty_h')}</h2>
					<p>{t('teams.empty')}</p>
					<a class="btn primary" href="/post?kind=team" data-testid="start-team">{t('teams.start')}</a>
				</div>
			</section>
		</div>
	{:else if data.total === 0}
		<!-- No rooms yet: two clear next steps across the full width, not a lone corner block. -->
		<div class="start">
			<section class="sc">
				<img src="/img/empty-home.svg" alt="" width="120" height="90" />
				<div>
					<h2>{t('start.have_h')}</h2>
					<p>{t('start.have')}{#if data.groups}{' '}<strong data-testid="share-promise">{t(data.groups === 1 ? 'share.groups_one' : 'share.groups', { n: data.groups })}</strong>{/if}</p>
					<a class="btn primary" href="/post">{t('rooms.post')}</a>
				</div>
			</section>
			<section class="sc">
				<span class="sc-ic"><Icon name="search" size={26} /></span>
				<div>
					<h2>{t('start.need_h')}</h2>
					<p>{t('start.need')}</p>
					<div class="sc-links">
						<a class="btn" href="/ikamet">{t('me.guide_ikamet')}</a>
						<a class="link" href="/safety">{t('me.guide_safety')}</a>
					</div>
				</div>
			</section>
		</div>
	{:else}
		<div class="empty">
			<h2>{team ? t('find.empty_team_h') : t('rooms.nofit_h')}</h2>
			<a class="btn block" href={home}>{t('rooms.clear')}</a>
		</div>
		{#if data.near.length}
			<h2 class="near-h">{t('rooms.nofit_body')}</h2>
			<ul class="list">
				{#each data.near as l (l.id)}<li><ListingCard {l} misses={l.misses} /></li>{/each}
			</ul>
		{/if}
	{/if}
	{#if team && data.total > 0}
		<section class="alert-cta poster" aria-labelledby="team-start-h">
			<span class="sc-ic"><Icon name="users" size={22} /></span>
			<div>
				<h2 id="team-start-h">{t('teams.start_h')}</h2>
				<p>{t('teams.start_body')}</p>
			</div>
			<a class="btn" href="/post?kind=team" data-testid="start-team">{t('teams.start')}</a>
		</section>
	{/if}
	{#if !team && data.total > 0}
		<section class="alert-cta poster" aria-labelledby="poster-h">
			<span class="sc-ic"><Icon name="plus" size={22} /></span>
			<div>
				<h2 id="poster-h">{t('start.have_h')}</h2>
				<p>{t('start.have')}{#if data.groups}{' '}<strong>{t(data.groups === 1 ? 'share.groups_one' : 'share.groups', { n: data.groups })}</strong>{/if}</p>
			</div>
			<a class="btn" href="/post">{t('rooms.post')}</a>
		</section>
	{/if}
	{#if data.alerts}
		<section class="alert-cta" aria-labelledby="alert-h">
			<span class="sc-ic"><Icon name="bell" size={22} /></span>
			<div>
				<h2 id="alert-h">{team ? t('alerts.cta_team_h') : t('alerts.cta_h')}</h2>
				<p>{team ? t('alerts.lead_team') : t('alerts.lead')}</p>
			</div>
			<a class="btn" href="/alerts?kind={data.kind}{data.query ? '&' + data.query : ''}" data-testid="alert-cta">{team ? t('alerts.cta_team') : t('alerts.cta')}</a>
		</section>
	{/if}
	</div>
	</div>
</div>

<section class="band soft" aria-labelledby="how-h">
	<div class="wrap wide">
		<h2 id="how-h" class="band-h">{t('how.h')}</h2>
		<ol class="steps">
			<li><span class="big num" aria-hidden="true">1</span><p>{t('how.1')}</p></li>
			<li><span class="big num" aria-hidden="true">2</span><p>{t('how.2')}</p></li>
			<li><span class="big num" aria-hidden="true">3</span><p>{t('how.3')}</p></li>
		</ol>
	</div>
</section>

<section class="band" aria-labelledby="ik-h">
	<div class="wrap wide split">
		<div class="split-text">
			<h2 id="ik-h" class="band-h">{t('home.ik_h')}</h2>
			<p class="band-lede">{t('home.ik_lede')}</p>
			<a class="btn" href="/ikamet">{t('kf.ik_more')}</a>
		</div>
		<ul class="answers">
			{#each ['lease', 'taahhut', 'no'] as const as k (k)}
				<li class={k}>
					<span class="chip {k === 'lease' ? 'ok' : k === 'taahhut' ? 'mid' : 'no'}">{#if k !== 'no'}<Icon name="check" size={14} />{/if}{t(`chip.${k}`)}</span>
					<p>{t(`ikamet.${k}_help`)}</p>
				</li>
			{/each}
		</ul>
	</div>
</section>

{#if !team}
	<section class="band ink" aria-labelledby="team-h">
		<div class="wrap wide split">
			<div class="split-text">
				<span class="ink-ic" aria-hidden="true"><Icon name="users" size={28} /></span>
				<h2 id="team-h" class="band-h">{t('teams.start_h')}</h2>
				<p class="band-lede">{t('teams.start_body')}</p>
			</div>
			<div class="team-side">
				<p>{t('listing.how_team_1')}</p>
				<p>{t('listing.how_team_3')}</p>
				<div class="acts">
					<a class="btn light" href="/post?kind=team">{t('teams.start')}</a>
					<a class="link" href="/?kind=team">{t('rooms.tab_teams')}</a>
				</div>
			</div>
		</div>
	</section>
{/if}

<section class="band rule-top" aria-labelledby="safe-h">
	<div class="wrap wide">
		<h2 id="safe-h" class="band-h">{t('safety.rules_h')}</h2>
		<ul class="rules">
			<li><span class="r-ic"><Icon name="lock" size={22} /></span><p>{t('safety.rule_1')}</p></li>
			<li><span class="r-ic"><Icon name="shield-check" size={22} /></span><p>{t('safety.rule_2')}</p></li>
			<li><span class="r-ic"><Icon name="flag" size={22} /></span><p>{t('safety.rule_3')}</p></li>
			<li><span class="r-ic"><Icon name="gender-female" size={22} /></span><p>{t('safety.rule_4')}</p></li>
		</ul>
		<a class="link more" href="/safety">{t('me.guide_safety')}<Icon name="chevron-right" size={18} /></a>
	</div>
</section>

{#snippet fields(p: string)}
	{#if team}<input type="hidden" name="kind" value="team" />{/if}
	<div class="field">
		<label for="{p}-area">{t('rooms.area')}</label>
		<select id="{p}-area" name="near" value={f.district ? 'd:' + f.district : ''}>
			<option value="">{t('rooms.area_any')}</option>
			{#each data.districts as d (d)}<option value={'d:' + d}>{d}</option>{/each}
		</select>
	</div>
	<div class="field">
		<label for="{p}-budget">{team ? t('post.budget_each') : t('rooms.max_label')}</label>
		<input id="{p}-budget" name="budget" type="number" inputmode="numeric" min="0" step="500" value={f.budget ?? ''} />
	</div>
	<ul class="rows">
		{#if !team}
		<li>
			<label class="switch">
				<span>{t('rooms.ikamet')}<small>{t('rooms.ikamet_sub')}</small></span>
				<input type="checkbox" name="ikamet" value="1" checked={Boolean(f.ikamet_ready)} />
			</label>
		</li>
		{/if}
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
			<a class="link" href={home}>{t('rooms.clear')}</a>
			<button class="btn primary">{team ? t('teams.show') : t('rooms.show')}</button>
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
	.kinds {
		display: flex;
		gap: 4px;
		margin-top: 20px;
		border-bottom: 1px solid var(--line);
	}
	.kinds a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 14px;
		font-weight: 600;
		color: var(--ink-2);
		text-decoration: none;
		border-bottom: 2px solid transparent;
		margin-bottom: -1px;
	}
	.kinds .kn {
		margin-left: 6px;
		padding: 0 7px;
		border-radius: 999px;
		background: var(--no-bg);
		color: var(--ink);
		font-size: 0.8125rem;
		line-height: 20px;
	}
	.kinds a.on {
		color: var(--ink);
		border-bottom-color: var(--ink);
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
		padding: 0 12px;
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
	.scene {
		display: none;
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
			grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
			gap: 32px 24px;
		}
	}
	@media (min-width: 900px) {
		.hero {
			display: grid;
			grid-template-columns: minmax(0, 1fr) 480px;
			gap: 48px;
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
		.scene {
			display: block;
			position: relative;
			height: 340px;
		}
		.sc-card,
		.sc-req,
		.sc-match {
			position: absolute;
			background: var(--bg);
			border-radius: 16px;
			box-shadow: 0 12px 32px rgb(21 23 26 / 0.12), 0 0 0 1px var(--line);
			animation: rise 600ms var(--ease) both;
		}
		.sc-card {
			left: 0;
			top: 64px;
			width: 260px;
			padding: 10px 10px 14px;
			z-index: 2;
			display: grid;
			gap: 4px;
		}
		.sc-ph {
			height: 150px;
			border-radius: 10px;
			margin-bottom: 6px;
			background: var(--accent-bg);
			display: grid;
			place-items: center;
		}
		.sc-price {
			font-weight: 700;
			font-size: 1.0625rem;
		}
		.sc-price span {
			font-weight: 400;
			font-size: 0.8125rem;
			color: var(--ink-2);
			margin-left: 3px;
		}
		.sc-where {
			font-size: 0.875rem;
			color: var(--ink-2);
			margin-bottom: 4px;
		}
		.sc-card .chip {
			justify-self: start;
		}
		.sc-req {
			right: 0;
			top: 0;
			width: 236px;
			padding: 16px;
			z-index: 1;
			animation-delay: 80ms;
		}
		.sc-k {
			font-weight: 700;
			font-size: 0.875rem;
		}
		.sc-msg {
			font-size: 0.875rem;
			margin: 8px 0;
			padding: 10px 12px;
			border-radius: 10px;
			background: var(--bg-2);
		}
		.sc-lock {
			display: flex;
			gap: 6px;
			align-items: center;
			font-size: 0.8125rem;
			color: var(--ok);
			font-weight: 600;
		}
		.sc-match {
			right: 24px;
			bottom: 24px;
			z-index: 3;
			display: flex;
			align-items: center;
			gap: 8px;
			padding: 12px 18px;
			border-radius: 999px;
			font-weight: 700;
			font-size: 0.9375rem;
			animation-delay: 160ms;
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
			margin-top: 28px;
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
		/* No rooms means no filter rail: the content takes the full width. */
		.layout:not(:has(> .rail)) {
			grid-template-columns: 1fr;
		}
		.start {
			grid-template-columns: 1fr 1fr;
			gap: 16px;
			margin-top: 32px;
		}
		.sc {
			padding: 28px;
			gap: 24px;
			align-items: center;
		}
		.sc img {
			width: 120px;
		}
		/* The rail shows titles only; the explanations live in the phone sheet. */
		.rail-form .switch small {
			display: none;
		}
	}
	@media (min-width: 900px) {
		.list {
			grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
		}
		/* Two or fewer rooms: keep cards at a sensible width instead of stretching. */
		.list:has(> li:nth-child(-n + 2):last-child) {
			grid-template-columns: repeat(2, minmax(0, 360px));
		}
	}
	.start {
		display: grid;
		gap: 12px;
		margin-top: 24px;
	}
	.sc {
		display: flex;
		gap: 16px;
		align-items: flex-start;
		padding: 20px;
		border-radius: 16px;
		background: var(--bg-2);
	}
	.sc img {
		width: 88px;
		height: auto;
		flex: none;
	}
	.sc-ic {
		width: 52px;
		height: 52px;
		border-radius: 50%;
		background: var(--bg);
		display: grid;
		place-items: center;
		flex: none;
		color: var(--accent);
	}
	.sc h2 {
		font-size: 1.125rem;
	}
	.sc p {
		margin: 4px 0 14px;
		color: var(--ink-2);
		font-size: 0.9375rem;
	}
	.sc .btn:not(.primary) {
		background: var(--bg);
		box-shadow: inset 0 0 0 1px var(--line);
	}
	.sc-links {
		display: flex;
		align-items: center;
		gap: 16px;
		flex-wrap: wrap;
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
	.alert-cta {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 12px 14px;
		align-items: start;
		margin-top: 24px;
		padding: 16px;
		border: 1px solid var(--line);
		border-radius: 12px;
	}
	.alert-cta h2 {
		font-size: 1.0625rem;
		margin: 0 0 4px;
	}
	.alert-cta p {
		margin: 0;
		color: var(--ink-2);
	}
	.alert-cta .sc-ic {
		width: 44px;
		height: 44px;
		background: var(--accent-bg);
	}
	.alert-cta .btn {
		grid-column: 1 / -1;
	}
	@media (min-width: 720px) {
		.alert-cta {
			grid-template-columns: auto 1fr auto;
			align-items: center;
		}
		.alert-cta .btn {
			grid-column: auto;
		}
	}

	.list-band {
		padding-bottom: 56px;
	}
	/* Bands: full-width sections that alternate white, warm grey and one ink band. */
	.band {
		padding: 56px 0;
	}
	.band.soft,
	.hero-band {
		background: var(--bg-2);
	}
	.hero-band {
		padding: 24px 0 32px;
		border-bottom: 1px solid var(--line);
	}
	.hero-band .hero h1 {
		font-size: clamp(2.125rem, 1.4rem + 3.2vw, 4rem);
		line-height: 1.04;
		letter-spacing: -0.035em;
		text-wrap: balance;
	}
	.hero-band .lede {
		font-size: clamp(1rem, 0.9rem + 0.5vw, 1.25rem);
		line-height: 1.5;
		max-width: 34em;
		margin-top: 14px;
	}
	.band-h {
		font-size: clamp(1.625rem, 1.2rem + 1.8vw, 2.5rem);
		line-height: 1.1;
		letter-spacing: -0.03em;
		text-wrap: balance;
		max-width: 18em;
	}
	.band-lede {
		margin-top: 12px;
		font-size: 1.0625rem;
		line-height: 1.55;
		color: var(--ink-2);
		max-width: 32em;
	}
	.steps {
		list-style: none;
		margin: 32px 0 0;
		padding: 0;
		display: grid;
		gap: 28px;
	}
	.steps li {
		display: grid;
		grid-template-columns: 56px 1fr;
		gap: 16px;
		align-items: start;
		align-content: start;
	}
	.steps .big {
		font-size: 3.5rem;
		line-height: 0.9;
		font-weight: 700;
		letter-spacing: -0.04em;
		color: var(--accent);
	}
	.steps p {
		font-size: 1.125rem;
		line-height: 1.45;
		font-weight: 600;
		padding-top: 4px;
	}
	.split {
		display: grid;
		gap: 32px;
	}
	.split-text .btn {
		margin-top: 24px;
	}
	.answers {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 12px;
	}
	.answers li {
		display: grid;
		gap: 10px;
		padding: 20px;
		border-radius: var(--r-photo);
		border: 1px solid var(--line);
		background: var(--bg);
		box-shadow: 0 6px 20px -12px rgb(21 23 26 / 0.18);
	}
	.answers .chip {
		justify-self: start;
	}
	.answers p {
		color: var(--ink-2);
		line-height: 1.5;
	}
	.band.rule-top {
		border-top: 1px solid var(--line);
	}
	.band.ink {
		background: var(--ink);
		color: #fff;
	}
	.band.ink .band-lede,
	.band.ink .team-side p {
		color: rgb(255 255 255 / 0.78);
	}
	.ink-ic {
		display: inline-grid;
		place-items: center;
		width: 52px;
		height: 52px;
		border-radius: 50%;
		background: var(--accent);
		color: #fff;
		margin-bottom: 20px;
	}
	.team-side {
		display: grid;
		gap: 14px;
		line-height: 1.55;
		align-content: center;
	}
	.acts {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 20px;
		margin-top: 8px;
	}
	.btn.light {
		background: #fff;
		color: var(--ink);
	}
	.btn.light:hover {
		background: var(--bg-2);
	}
	.band.ink .link {
		color: #fff;
	}
	.rules {
		list-style: none;
		margin: 28px 0 0;
		padding: 0;
		display: grid;
		gap: 20px;
	}
	.rules li {
		display: grid;
		grid-template-columns: 44px 1fr;
		gap: 14px;
		align-items: start;
	}
	.r-ic {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--accent-bg);
		color: var(--accent);
	}
	.rules p {
		line-height: 1.5;
		padding-top: 10px;
	}
	.more {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-top: 28px;
		font-weight: 600;
	}
	@media (min-width: 900px) {
		.band {
			padding: 96px 0;
		}
		.hero-band {
			padding: 40px 0 56px;
		}
		.list-band {
			padding-bottom: 96px;
		}
		.steps {
			grid-template-columns: repeat(3, 1fr);
			gap: 40px;
			margin-top: 48px;
		}
		.steps li {
			grid-template-columns: 1fr;
			gap: 12px;
			padding-top: 24px;
			border-top: 1px solid var(--field);
		}
		.steps .big {
			font-size: 5rem;
		}
		.steps p {
			font-size: 1.25rem;
			max-width: 18em;
		}
		.split {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
			gap: 72px;
			align-items: center;
		}
		.answers li {
			grid-template-columns: 210px 1fr;
			align-items: center;
			gap: 20px;
			padding: 22px 24px;
		}
		.rules {
			grid-template-columns: repeat(2, 1fr);
			gap: 32px 56px;
			margin-top: 48px;
		}
	}
</style>

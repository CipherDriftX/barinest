<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import ListingCard from '#lib/components/ListingCard.svelte';
	import { t, money, date, ago } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	// The decision screen (docs/redesign.md 7.2): photo, the ikamet answer, who posted it,
	// and one fixed bar with the price and Request. Opened from WhatsApp, so it ships no JS.
	let { data }: PageProps = $props();
	const l = $derived(data.listing);
	const url = $derived(`${data.origin}/r/${l.id}`);
	// A team-up is a group looking for a whole flat together: no photos, no ikamet answer, a budget each.
	const team = $derived(l.kind === 'team');
	const title = $derived(team ? t('listing.team_in', { n: l.team_size ?? 2, district: l.district }) : t('listing.room_in', { district: l.district }));
	const ik = $derived(l.ikamet ?? 'no');
	const ogDesc = $derived(
		[`${money(l.rent_share)} TL ${team ? t('card.each') : t('common.per_month')}`, l.women_only ? t('listing.women_only') : null, `${t('ikamet.label')}: ${team ? t('ikamet.team') : t(`ikamet.${ik}`)}`, t('listing.from', { date: date(l.move_in) })]
			.filter(Boolean)
			.join(' · ')
	);
	const shareText = $derived(`${title} · ${money(l.rent_share)} TL\n${url}`);
	const filled = $derived(l.status === 'filled');
	const menBlocked = $derived(Boolean(l.women_only) && data.me && data.me.gender !== 'f');
	// The host already has a row of their own; list only the other people living there.
	const others = $derived(l.people.filter((p, i) => !(i === 0 && p.name.trim().toLowerCase() === l.host.first_name.trim().toLowerCase())));
</script>

<svelte:head>
	<title>{title} · {money(l.rent_share)} TL · BARINEST</title>
	<meta name="description" content={ogDesc} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="BARINEST" />
	<meta property="og:title" content="{title} · {money(l.rent_share)} TL" />
	<meta property="og:description" content={ogDesc} />
	<meta property="og:url" content={url} />
	{#if l.photos[0]}
		<meta property="og:image" content="{data.origin}/media/{l.photos[0].file}-og.jpg" />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta property="og:image:alt" content={t('listing.photo_alt', { n: 1, district: l.district })} />
	{/if}
	<meta name="twitter:card" content="summary_large_image" />
	<link rel="canonical" href={url} />
</svelte:head>

<article class="room with-bar">
	<div class="media">
		<nav class="over" aria-label={t('common.back')}>
			<a class="round" href="/" aria-label={t('common.back')}><Icon name="arrow-left" size={22} /></a>
			<a class="round" href="https://wa.me/?text={encodeURIComponent(shareText)}" target="_blank" rel="noopener" aria-label={t('common.share_whatsapp')}><Icon name="share" size={20} /></a>
		</nav>
		{#if l.photos.length}
			<!-- Phone: a swipe strip. Desktop: one big photo and up to four small ones. A phone always gets
			     the 640 px file (D3, and mobile data costs students money); a desktop gets 1280 px. -->
			<div class="gallery n{Math.min(l.photos.length, 5)}" role="region" aria-label={t('listing.photos')} tabindex="-1">
				{#each l.photos as p, i (p.file)}
					<figure class="shimmer">
						<picture>
							<source media="(min-width: 900px)" srcset="/media/{p.file}.webp" />
							<img
							src="/media/{p.file}-s.webp"
							width={p.w}
							height={p.h}
							alt={p.label ?? t('listing.photo_alt', { n: i + 1, district: l.district })}
							loading={i === 0 ? 'eager' : 'lazy'}
							fetchpriority={i === 0 ? 'high' : undefined}
							decoding="async"
							/>
						</picture>
						{#if l.photos.length > 1}<span class="count num">{i + 1} / {l.photos.length}</span>{/if}
					</figure>
				{/each}
			</div>
		{:else}
			<div class="nophoto">{#if team}<Icon name="users" size={40} />{/if}</div>
		{/if}
	</div>

	<div class="body">
	<div class="wrap">
		{#if filled}<p class="notice info taken" role="status"><Icon name="check" size={18} /><strong>{team ? t('listing.filled_team_h') : t('listing.filled_h')}</strong></p>{/if}

		<header class="head">
			<h1>{title}{#if l.neighborhood}<span class="muted">, {l.neighborhood}</span>{/if}</h1>
			{#if l.university}
				<p class="sub">{l.commute_min ? t('listing.commute', { min: l.commute_min, uni: l.university }) : t('listing.near_uni', { uni: l.university })}</p>
			{/if}
		</header>

		<!-- The numbers a seeker compares, side by side. Only what the host gave. -->
		<dl class="keyfacts">
			{#if team}
			<div><dt>{t('kf.budget_each')}</dt><dd class="num">{money(l.rent_share)} TL</dd></div>
			<div><dt>{t('kf.team')}</dt><dd>{t('common.people_n', { n: l.team_size ?? 2 })}</dd></div>
			<div><dt>{t('kf.move')}</dt><dd>{date(l.move_in, { day: 'numeric', month: 'short' })}</dd></div>
			{:else}
			<div><dt>{t('kf.rent')}</dt><dd class="num">{money(l.rent_share)} TL</dd></div>
			<div><dt>{t('kf.bills')}</dt><dd>{l.bills_mode === 'included' ? t('kf.included') : l.bills_est ? `~${money(l.bills_est)} TL` : t('kf.extra')}</dd></div>
			{#if l.deposit !== null}<div><dt>{t('kf.deposit')}</dt><dd class="num">{l.deposit === 0 ? t('kf.none') : `${money(l.deposit)} TL`}</dd></div>{/if}
			<div><dt>{t('kf.free')}</dt><dd>{date(l.move_in, { day: 'numeric', month: 'short' })}</dd></div>
			{#if l.min_stay_months}<div><dt>{t('kf.min')}</dt><dd>{l.min_stay_months === 1 ? t('common.month') : t('common.months', { n: l.min_stay_months })}</dd></div>{/if}
			{/if}
		</dl>

		{#if team}
			<section class="ikpanel lease" aria-label={t('listing.how_team')}>
				<Icon name="file-certificate" size={24} />
				<div>
					<p class="ik-k">{t('listing.how_team')}</p>
					<p class="ik-a">{t('ikamet.team')}</p>
					<p class="ik-h">{t('listing.how_team_1')}</p>
					<p class="ik-h">{t('listing.how_team_2')}</p>
					<p class="ik-h">{t('listing.how_team_3')} <a href="/ikamet">{t('kf.ik_more')}</a></p>
				</div>
			</section>
		{:else}
		<section class="ikpanel {ik}" aria-label={t('ikamet.label')}>
			<Icon name="file-certificate" size={24} />
			<div>
				<p class="ik-k">{t('ikamet.label')}</p>
				<p class="ik-a">{t(`ikamet.${ik}`)}</p>
				<p class="ik-h">{t(`ikamet.${ik}_help` as Key)} <a href="/ikamet">{t('kf.ik_more')}</a></p>
			</div>
		</section>
		{/if}

		<ul class="facts plain-facts">
			<li>
				<Icon name={l.women_only ? 'gender-female' : 'users'} size={22} />
				<span>{l.women_only ? t('room.women_full') : t('room.anyone')}</span>
			</li>
		</ul>
		{#if l.near.length}
			<section class="getting" aria-labelledby="near-h">
				<h2 id="near-h">{t('near.h')}</h2>
				<ul class="facts">
					{#each l.near as n (n.kind)}
						<li>
							<Icon name={n.kind === 'university' ? 'school' : n.kind === 'ferry' ? 'map' : 'train'} size={22} />
							<span>{n.kind === 'university' ? t('near.university', { min: n.min, uni: n.name }) : t(`near.${n.kind}` as Key, { min: n.min })}{#if n.kind !== 'university'}<small>{n.name}</small>{/if}</span>
						</li>
					{/each}
				</ul>
				<p class="near-note">{t('near.note')}</p>
			</section>
		{/if}
		{#if l.closed_area}<p class="notice"><Icon name="alert-triangle" size={18} /><span>{t('listing.closed_area')}</span></p>{/if}

		<section class="section host" aria-label={t('room.host')}>
			<span class="avatar" aria-hidden="true">{l.host.first_name.slice(0, 1).toUpperCase()}</span>
			<div>
				<p class="name">{l.host.first_name}</p>
				<ul class="checks">
					{#if l.host.phone_verified}<li class="check"><Icon name="check" size={16} />{t('badge.phone')}</li>{/if}
					{#if l.host.google}<li class="check"><Icon name="check" size={16} />{t('badge.google')}</li>{/if}
					{#if l.host.student_verified_at}<li class="check"><Icon name="check" size={16} />{t('badge.student')}</li>{/if}
					{#if l.video_checked_at}<li class="check"><Icon name="check" size={16} />{t('badge.video')}</li>{/if}
				</ul>
			</div>
		</section>
		{#if l.note}<p class="note">{l.note}</p>{/if}

		{#if others.length}
			<section class="section">
				<h2>{team ? t('listing.who_team') : t('listing.who')}</h2>
				<ul class="rows people">
					{#each others as p, i (i)}
						<li><span class="avatar sm" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span><span><strong>{p.name}</strong>{#if p.university}<span class="muted">, {p.university}</span>{/if}</span></li>
					{/each}
				</ul>
			</section>
		{/if}

		<section class="section safety">
			<p><Icon name="shield-check" size={20} /><span>{t('room.safety')} <a href="/safety">{t('room.safety_link')}</a></span></p>
			<p class="muted small">{t('listing.posted', { ago: ago(l.created_at) })}{#if data.requestCount}{' · '}{t('listing.requests_count', { n: data.requestCount })}{/if}</p>
			{#if !data.own}<a class="link" href="/report?l={l.id}" rel="nofollow"><Icon name="flag" size={18} />{t('listing.report')}</a>{/if}
		</section>

		{#if filled}
			<section class="section">
				<h2>{t('listing.similar')}</h2>
				{#if data.similar.length}
					<ul class="similar">{#each data.similar as s (s.id)}<li><ListingCard l={s} /></li>{/each}</ul>
				{:else}
					<p class="muted">{t('room.no_similar')}</p>
				{/if}
			</section>
		{/if}
	</div>

	<aside class="bar book" aria-label={t('room.book')}>
		<div class="wrap">
			<p class="price"><strong class="num">{money(l.rent_share)} TL</strong><span>{team ? t('card.each') : t('rooms.month')}</span></p>
			{#if data.own}
				<a class="btn" href="/p/{l.id}">{t('room.manage')}</a>
			{:else if data.mine}
				<a class="btn" href={data.mine.status === 'accepted' ? `/match/${data.mine.id}` : '/requests?tab=sent'}>{t('listing.see_request')}</a>
			{:else if filled}
				<a class="btn" href="/">{t('room.other_rooms')}</a>
			{:else if menBlocked}
				<p class="blocked">{t('room.women_block')}</p>
			{:else}
				<a class="btn primary" href="/r/{l.id}/request" data-testid="request">{team ? t('listing.request_team') : t('listing.request_room')}</a>
			{/if}
			<p class="book-note"><Icon name="lock" size={16} />{t('request.promise')}</p>
			<p class="book-share"><a href="https://wa.me/?text={encodeURIComponent(shareText)}" target="_blank" rel="noopener"><Icon name="whatsapp" size={16} />{t('common.share_whatsapp')}</a></p>
		</div>
	</aside>
	</div>
</article>

<style>
	.media {
		position: relative;
		max-width: 600px;
		margin: 0 auto;
	}
	.over {
		position: absolute;
		inset: 12px 12px auto;
		z-index: 2;
		display: flex;
		justify-content: space-between;
		pointer-events: none;
	}
	.round {
		pointer-events: auto;
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background: var(--bg);
		color: var(--ink);
		display: grid;
		place-items: center;
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.25);
	}
	.round::after {
		content: '';
		position: absolute;
		width: 48px;
		height: 48px;
	}
	.gallery {
		display: flex;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
	}
	.gallery::-webkit-scrollbar {
		display: none;
	}
	figure {
		position: relative;
		margin: 0;
		flex: 0 0 100%;
		scroll-snap-align: start;
	}
	figure img {
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
		object-fit: cover;
	}
	.nophoto {
		display: grid;
		place-items: center;
		height: 72px;
		color: var(--accent);
	}
	.nophoto:not(:empty) {
		height: 132px;
		background: var(--accent-bg);
	}
	.count {
		position: absolute;
		right: 12px;
		bottom: 12px;
		padding: 3px 10px;
		border-radius: 999px;
		background: rgb(0 0 0 / 0.65);
		color: #fff;
		font-size: 0.8125rem;
		font-weight: 600;
	}
	@media (min-width: 600px) {
		figure img {
			border-radius: 0 0 var(--r-photo) var(--r-photo);
		}
	}
	.taken {
		margin-top: 16px;
	}
	.head {
		padding: 20px 0 16px;
	}
	.sub {
		margin-top: 4px;
		color: var(--ink-2);
	}
	.facts.section {
		padding: 20px 0;
	}
	.keyfacts {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 1px;
		margin: 0;
		border: 1px solid var(--line);
		border-radius: var(--r-photo);
		overflow: hidden;
		background: var(--line);
	}
	.keyfacts > div {
		background: var(--bg);
		padding: 12px 14px;
	}
	.keyfacts > div:last-child:nth-child(odd) {
		grid-column: 1 / -1;
	}
	.keyfacts dt {
		font-size: 0.8125rem;
		color: var(--ink-2);
	}
	.keyfacts dd {
		margin: 2px 0 0;
		font-weight: 700;
		font-size: 1.0625rem;
	}
	.ikpanel {
		display: flex;
		gap: 12px;
		margin-top: 16px;
		padding: 16px;
		border-radius: var(--r-photo);
		background: var(--no-bg);
	}
	.ikpanel > :global(svg) {
		flex: none;
		margin-top: 2px;
	}
	.ikpanel.lease {
		background: var(--ok-bg);
	}
	.ikpanel.lease > :global(svg),
	.ikpanel.lease .ik-k {
		color: var(--ok);
	}
	.ikpanel.taahhut {
		background: var(--mid-bg);
	}
	.ikpanel.taahhut > :global(svg),
	.ikpanel.taahhut .ik-k {
		color: var(--mid);
	}
	.ik-k {
		font-size: 0.8125rem;
		font-weight: 700;
		letter-spacing: 0.02em;
	}
	.ik-a {
		font-weight: 700;
		font-size: 1.0625rem;
		margin-top: 2px;
	}
	.ik-h {
		font-size: 0.9375rem;
		color: var(--ink-2);
		margin-top: 4px;
	}
	.plain-facts {
		padding: 18px 0 20px;
	}
	.getting {
		border-top: 1px solid var(--line);
		padding: 20px 0;
	}
	.getting h2 {
		font-size: 1.0625rem;
		margin-bottom: 14px;
	}
	.getting .facts {
		gap: 12px;
	}
	.near-note {
		margin-top: 12px;
		font-size: 0.8125rem;
		color: var(--ink-2);
	}
	.host {
		display: flex;
		gap: 14px;
		align-items: center;
	}
	.name {
		font-weight: 600;
		font-size: 1.0625rem;
	}
	.checks {
		list-style: none;
		margin: 2px 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 2px 12px;
	}
	.note {
		margin: -4px 0 20px;
		white-space: pre-line;
	}
	.people li {
		display: flex;
		gap: 12px;
		align-items: center;
		min-height: 52px;
	}
	.avatar.sm {
		width: 36px;
		height: 36px;
		font-size: 0.9375rem;
	}
	.safety p:first-child {
		display: flex;
		gap: 10px;
		align-items: flex-start;
	}
	.safety p:first-child > :global(svg) {
		flex: none;
		margin-top: 2px;
		color: var(--ok);
	}
	.safety .muted {
		margin-top: 12px;
	}
	.similar {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 24px;
	}
	.price {
		display: grid;
		line-height: 1.25;
	}
	.price strong {
		font-size: 1.125rem;
	}
	.price span {
		color: var(--ink-2);
		font-size: 0.875rem;
	}
	.bar .btn {
		min-width: 160px;
	}
	.blocked {
		color: var(--ink-2);
		font-size: 0.9375rem;
		text-align: right;
		max-width: 60%;
	}
	.book-note,
	.book-share {
		display: none;
	}
	@media (max-width: 899px) {
		.gallery figure img {
			aspect-ratio: 4 / 3;
		}
	}
	@media (min-width: 900px) {
		.media {
			max-width: 1200px;
			padding: 24px var(--gutter) 0;
		}
		.over,
		.count {
			display: none;
		}
		.gallery {
			display: grid;
			gap: 8px;
			height: 440px;
			border-radius: var(--r-photo);
			overflow: hidden;
			grid-template-rows: 1fr 1fr;
		}
		.gallery figure {
			min-width: 0;
			min-height: 0;
		}
		.gallery picture {
			display: block;
			height: 100%;
		}
		.gallery figure img {
			width: 100%;
			height: 100%;
			aspect-ratio: auto;
			border-radius: 0;
			transition: filter 200ms var(--ease);
		}
		.gallery figure:hover img {
			filter: brightness(0.92);
		}
		.gallery figure:first-child {
			grid-row: 1 / span 2;
		}
		.gallery figure:nth-child(n + 6) {
			display: none;
		}
		.n1 {
			grid-template-columns: 1fr;
		}
		.n2 {
			grid-template-columns: 1fr 1fr;
		}
		.n2 figure:nth-child(2) {
			grid-row: 1 / span 2;
		}
		.n3 {
			grid-template-columns: 2fr 1fr;
		}
		.n4,
		.n5 {
			grid-template-columns: 2fr 1fr 1fr;
		}
		.n4 figure:nth-child(4) {
			grid-column: 2 / span 2;
		}
		.body {
			max-width: 1200px;
			margin: 0 auto;
			padding: 0 var(--gutter);
			display: grid;
			grid-template-columns: minmax(0, 1fr) 360px;
			gap: 72px;
			align-items: start;
		}
		.body > .wrap {
			max-width: none;
			padding: 0;
		}
		.head {
			padding-top: 32px;
		}
		.head h1 {
			font-size: 1.75rem;
		}
		.keyfacts {
			grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
		}
		.keyfacts > div:last-child:nth-child(odd) {
			grid-column: auto;
		}
		.book {
			position: sticky;
			top: 104px;
			margin-top: 32px;
			padding: 24px;
			border: 1px solid var(--line);
			border-radius: var(--r-photo);
			background: var(--bg);
			box-shadow: 0 6px 24px rgb(21 23 26 / 0.08);
		}
		.book > .wrap {
			flex-direction: column;
			align-items: stretch;
			gap: 16px;
		}
		.book .price {
			display: flex;
			align-items: baseline;
			gap: 6px;
		}
		.book .price strong {
			font-size: 1.5rem;
		}
		.book .btn {
			width: 100%;
			min-height: 52px;
		}
		.book-note {
			display: flex;
			gap: 8px;
			font-size: 0.875rem;
			color: var(--ink-2);
		}
		.book-note :global(svg) {
			flex: none;
			margin-top: 2px;
			color: var(--ok);
		}
		.book-share {
			display: block;
			border-top: 1px solid var(--line);
			padding-top: 14px;
		}
		.book-share a {
			display: inline-flex;
			align-items: center;
			gap: 8px;
			font-weight: 600;
			font-size: 0.9375rem;
			text-decoration: none;
		}
		.blocked {
			text-align: left;
			max-width: none;
		}
		.similar {
			grid-template-columns: repeat(2, 1fr);
		}
	}
</style>

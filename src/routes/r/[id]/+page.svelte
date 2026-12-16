<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Badges from '#lib/components/Badges.svelte';
	import ListingCard from '#lib/components/ListingCard.svelte';
	import { t, money, date, ago } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const l = $derived(data.listing);
	const room = $derived(l.kind === 'room');
	const url = $derived(`${data.origin}/r/${l.id}`);
	const title = $derived(room ? t('listing.room_in', { district: l.district }) : t('listing.team_in', { n: l.team_size ?? 2, district: l.district }));
	const bills = $derived(
		l.bills_mode === 'included' ? t('listing.bills_included') : l.bills_est ? t('listing.bills_about', { n: money(l.bills_est) }) : t('listing.bills_unknown')
	);
	const deposit = $derived(l.deposit === null ? t('listing.deposit_unknown') : l.deposit === 0 ? t('listing.no_deposit') : t('listing.deposit', { n: money(l.deposit) }));
	const ogDesc = $derived(
		[`${money(l.rent_share)} TL ${t('common.per_month')}`, l.women_only ? t('listing.women_only') : null, room && l.ikamet ? `${t('ikamet.label')}: ${t(`ikamet.${l.ikamet}`)}` : null, t('listing.from', { date: date(l.move_in) })]
			.filter(Boolean)
			.join(' · ')
	);
	const shareText = $derived(`${title} · ${money(l.rent_share)} TL\n${url}`);
	const filled = $derived(l.status === 'filled');
	const factKeys = $derived((['smoking', 'quiet', 'clean', 'guests', 'food'] as const).filter((k) => l.facts[k]));
</script>

<svelte:head>
	<title>{title} · {money(l.rent_share)} TL · Hamkhooneh</title>
	<meta name="description" content={ogDesc} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Hamkhooneh" />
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
	<!-- The page ships no framework JS (csr = false); this is the only script: copy the link. -->
	{@html `<script>document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-copy]');if(!b)return;navigator.clipboard&&navigator.clipboard.writeText(b.dataset.copy).then(function(){b.lastChild.textContent=b.dataset.done})})</script>`}
</svelte:head>

<article class="listing">
	{#if filled}
		<div class="wrap"><div class="notice info filled" role="status"><Icon name="check" /><strong>{room ? t('listing.filled_h') : t('listing.filled_team_h')}</strong></div></div>
	{/if}

	{#if l.photos.length}
		<div class="gallery" aria-label={t('listing.photos')} role="region" tabindex="-1">
			{#each l.photos as p, i (p.file)}
				<figure>
					<img
						src="/media/{p.file}.webp"
						srcset="/media/{p.file}-s.webp 640w, /media/{p.file}.webp {p.w}w"
						sizes="(max-width: 620px) 88vw, 560px"
						width={p.w}
						height={p.h}
						alt={p.label ?? t('listing.photo_alt', { n: i + 1, district: l.district })}
						loading={i === 0 ? 'eager' : 'lazy'}
						fetchpriority={i === 0 ? 'high' : undefined}
						decoding="async"
					/>
					<span class="count num">{i + 1}/{l.photos.length}</span>
				</figure>
			{/each}
		</div>
	{/if}

	<div class="wrap">
		<header class="head">
			<h1 class="title">{title}{#if l.neighborhood}<span class="muted">, {l.neighborhood}</span>{/if}</h1>
			<p class="rent"><span class="num">{money(l.rent_share)}</span><span class="cur">TL</span></p>
			<p class="rent-sub">{room ? t('listing.your_share') : t('listing.budget_each')}, {t('common.per_month')}</p>
			<p class="money-line">{bills} · {deposit}</p>
			<ul class="key">
				{#if l.university}
					<li><Icon name="train" size={18} /><span>{l.commute_min ? t('listing.commute', { min: l.commute_min, uni: l.university }) : t('listing.near_uni', { uni: l.university })}{#if l.commute_min}{' '}<small>({t('listing.commute_note')})</small>{/if}</span></li>
				{/if}
				<li><Icon name="calendar" size={18} /><span>{t('listing.from', { date: date(l.move_in, { day: 'numeric', month: 'long' }) })}{#if l.min_stay_months}, {t('listing.min_stay', { n: l.min_stay_months === 1 ? t('common.month') : t('common.months', { n: l.min_stay_months }) })}{/if}</span></li>
				<li><Icon name="users" size={18} /><span>{l.women_only ? t('listing.women_only') : t('listing.mixed')}{#if l.verified_women_only}. {t('listing.verified_women_only')}{/if}</span></li>
			</ul>
		</header>

		<section class="ikamet" class:no={room && l.ikamet === 'no'} aria-labelledby="ik-h">
			<h2 id="ik-h"><Icon name="file-certificate" size={20} />{t('ikamet.label')}</h2>
			{#if room && l.ikamet}
				<p class="ans">{t(`ikamet.${l.ikamet}`)}</p>
				<p class="help">{t(`ikamet.${l.ikamet}_help` as Key)}</p>
			{:else}
				<p class="ans">{t('ikamet.team')}</p>
				<p class="help">{t('listing.how_team_1')}</p>
			{/if}
			{#if l.closed_area}<p class="closed"><Icon name="alert-triangle" size={18} />{t('listing.closed_area')}</p>{/if}
		</section>

		{#if data.fit.length}
			<ul class="fit">
				{#each data.fit as f (f.key)}<li class:clash={/clash|over/.test(f.key)}>{t(f.key, f.params)}</li>{/each}
			</ul>
		{/if}

		{#if l.people.length}
			<section class="section">
				<h2>{room ? t('listing.who') : t('listing.who_team')}</h2>
				<ul class="people">
					{#each l.people as p, i (i)}
						<li>
							<span class="av" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>
							<div>
								<strong>{p.name}</strong>{#if p.university}<span class="muted">, {p.university}</span>{/if}
								{#if p.prompt && p.answer}<p class="prompt"><span class="muted">{t(`prompt.${p.prompt}` as Key)}</span> {p.answer}</p>{/if}
							</div>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if factKeys.length}
			<section class="section">
				<h2>{t('listing.house')}</h2>
				<dl class="facts">
					{#each factKeys as k (k)}
						<dt>{t(`fact.${k}` as Key)}</dt>
						<dd>{t(`fact.${k}.${l.facts[k]}` as Key)}</dd>
					{/each}
				</dl>
			</section>
		{/if}

		{#if l.note}
			<section class="section">
				<h2>{t('listing.note', { name: l.host.first_name })}</h2>
				<p class="note">{l.note}</p>
			</section>
		{/if}

		{#if !room}
			<section class="section">
				<h2>{t('listing.how_team')}</h2>
				<ol class="how">
					<li>{t('listing.how_team_1')}</li>
					<li>{t('listing.how_team_2')}</li>
					<li>{t('listing.how_team_3')}</li>
				</ol>
			</section>
		{/if}

		<section class="section">
			<h2>{t('listing.trust')}</h2>
			<Badges phone={l.host.phone_verified} student={l.host.student_verified_at} studentCheck={l.host.student_check} video={l.video_checked_at} />
			<p class="muted small posted">{t('listing.posted', { ago: ago(l.created_at) })}{#if data.requestCount}. {t('listing.requests_count', { n: data.requestCount })}{/if}</p>
		</section>

		{#if filled}
			<section class="section">
				<h2>{t('listing.similar')}</h2>
				{#if data.similar.length}
					<div class="grid">{#each data.similar as s (s.id)}<ListingCard l={s} />{/each}</div>
				{:else}
					<p>{t('listing.no_similar')}</p>
				{/if}
			</section>
		{/if}

		<section class="section more">
			<div class="row share">
				<a class="btn secondary" href="https://wa.me/?text={encodeURIComponent(shareText)}" target="_blank" rel="noopener"><Icon name="whatsapp" size={18} />{t('common.share_whatsapp')}</a>
				<button type="button" class="btn secondary" data-copy={url} data-done={t('common.copied')}><Icon name="copy" size={18} /><span>{t('common.copy_link')}</span></button>
			</div>
			<a class="link" href="/alerts?from={l.id}"><Icon name="bell" size={18} />{t('listing.alerts')}</a>
			<a class="link" href="/post"><Icon name="door" size={18} />{t('listing.have_room')}</a>
			{#if !data.own}<a class="link" href="/report?l={l.id}" rel="nofollow"><Icon name="flag" size={18} />{t('listing.report')}</a>{/if}
		</section>
	</div>

	<div class="actionbar">
		<div class="wrap">
			{#if data.own}
				<a class="btn secondary block" href="/p/{l.id}">{t('listing.own_status')}</a>
			{:else if data.mine}
				<a class="btn secondary block" href={data.mine.status === 'accepted' ? `/match/${data.mine.id}` : '/requests?tab=sent'}>{t('listing.see_request')}</a>
			{:else if filled}
				<a class="btn primary block" href="/alerts?from={l.id}"><Icon name="bell" size={20} />{t('listing.alerts')}</a>
			{:else}
				<a class="btn primary block" href="/r/{l.id}/request" data-testid="request">{room ? t('listing.request_room') : t('listing.request_team')}</a>
			{/if}
		</div>
	</div>
</article>

<style>
	.gallery {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		padding: 0 var(--gutter) 4px;
		scrollbar-width: none;
		max-width: 620px;
		margin: 0 auto;
	}
	.gallery::-webkit-scrollbar {
		display: none;
	}
	figure {
		position: relative;
		margin: 0;
		flex: 0 0 88%;
		scroll-snap-align: center;
	}
	figure:only-child {
		flex-basis: 100%;
	}
	figure img {
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		border-radius: var(--r-l);
		background: var(--paper-2);
	}
	.count {
		position: absolute;
		right: 10px;
		bottom: 10px;
		padding: 3px 8px;
		border-radius: 999px;
		background: rgb(20 18 15 / 0.72);
		color: #fff;
		font-size: 0.8rem;
		font-weight: 700;
	}
	.filled {
		margin: 4px 0 14px;
	}
	.head {
		padding: 18px 0 6px;
	}
	.title {
		font-size: 1.3rem;
		font-weight: 750;
	}
	.rent {
		margin-top: 10px;
		display: flex;
		align-items: baseline;
		gap: 6px;
	}
	.rent .num {
		font-variant-numeric: lining-nums proportional-nums;
		font-feature-settings: normal;
		font-size: clamp(2.6rem, 13vw, 3.4rem);
		font-weight: 850;
		letter-spacing: -0.03em;
		line-height: 1;
	}
	.cur {
		font: 750 1.3rem/1 var(--display);
	}
	.rent-sub {
		color: var(--ink-2);
		font-weight: 600;
	}
	.money-line {
		margin-top: 6px;
		color: var(--ink-2);
	}
	.key {
		list-style: none;
		margin: 16px 0 0;
		padding: 0;
		display: grid;
		gap: 10px;
	}
	.key li {
		display: flex;
		gap: 10px;
		align-items: flex-start;
	}
	.key li :global(svg) {
		flex: none;
		margin-top: 2px;
		color: var(--ink-3);
	}
	.key small {
		color: var(--ink-3);
	}
	.ikamet {
		margin: 18px 0;
		padding: 16px;
		border-radius: var(--r-l);
		border: 1.5px solid var(--ok);
		background: var(--ok-soft);
		display: grid;
		gap: 8px;
	}
	.ikamet.no {
		border-color: var(--bad);
		background: var(--bad-soft);
	}
	.ikamet h2 {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 1rem;
		color: var(--ink-2);
	}
	.ans {
		font: 750 1.2rem/1.3 var(--display);
	}
	.help {
		color: var(--ink-2);
		font-size: 0.95rem;
	}
	.closed {
		display: flex;
		gap: 8px;
		font-weight: 600;
		color: var(--warn-ink);
	}
	.closed :global(svg) {
		flex: none;
		margin-top: 2px;
	}
	.fit {
		margin: 0 0 14px;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 6px;
		font-weight: 600;
	}
	.fit li::before {
		content: '';
		display: inline-block;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--ok);
		margin-right: 10px;
	}
	.fit li.clash::before {
		background: var(--act);
	}
	.people {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 14px;
	}
	.people li {
		display: flex;
		gap: 12px;
	}
	.av {
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--paper-2);
		display: grid;
		place-items: center;
		font: 800 1.1rem/1 var(--display);
		flex: none;
	}
	.prompt {
		margin-top: 4px;
	}
	.note {
		white-space: pre-line;
	}
	.how {
		margin: 0;
		padding-left: 20px;
		display: grid;
		gap: 8px;
	}
	.posted {
		margin-top: 14px;
	}
	.grid {
		display: grid;
		gap: 14px;
	}
	.more {
		display: grid;
		gap: 4px;
		justify-items: start;
	}
	.share {
		margin-bottom: 8px;
	}
</style>

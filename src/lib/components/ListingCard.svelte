<script lang="ts">
	import Icon from './Icon.svelte';
	import { t, money, date, ago } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	type Card = {
		id: string;
		kind?: 'room' | 'team';
		team_size?: number | null;
		district: string;
		neighborhood?: string | null;
		university?: string | null;
		commute_min?: number | null;
		rent_share: number;
		bills_mode?: 'included' | 'extra';
		bills_est?: number | null;
		deposit?: number | null;
		move_in: string;
		ikamet: 'lease' | 'taahhut' | 'no' | null;
		women_only: number;
		created_at?: string;
		photos: { file: string; w?: number; h?: number }[];
		host?: { first_name: string; phone_verified: boolean; student_verified_at: string | null };
		requests?: number;
		near?: { kind: string; name: string; min: number; meters: number; mode: string }[];
	};
	let { l, misses = [], eager = false }: { l: Card; misses?: string[]; eager?: boolean } = $props();
	const photo = $derived(l.photos[0]?.file);
	const src = $derived(photo?.startsWith('img:') ? `/img/${photo.slice(4)}-800.webp` : `/media/${photo}-s.webp`);
	const ik = $derived(l.ikamet ?? 'no');
	const stop = $derived((l.near ?? []).find((n) => n.kind !== 'university'));
	const team = $derived(l.kind === 'team');
	const bills = $derived(team ? '' : l.bills_mode === 'included' ? t('card.bills_in') : l.bills_est ? t('card.bills_plus', { n: money(l.bills_est) }) : '');
</script>

<!-- Enough to decide without opening it (docs/redesign-v3.md 5): price and bills, where, when,
     the ikamet answer, and who posted it. Fields the host left empty are not shown. -->
<a class="room" href="/r/{l.id}">
	<div class="ph shimmer" class:nophoto={!photo}>
		{#if photo}
			<img
				{src}
				alt={t('listing.photo_alt', { n: 1, district: l.district })}
				loading={eager ? 'eager' : 'lazy'}
				fetchpriority={eager ? 'high' : undefined}
				decoding="async"
				width="640"
				height="480"
			/>
			{#if l.photos.length > 1}<span class="badge num"><Icon name="photo" size={14} />{l.photos.length}</span>{/if}
		{:else}
			<span class="none">{#if team}<Icon name="users" size={28} /><strong>{t('listing.team_in', { n: l.team_size ?? 2, district: l.district })}</strong>{:else}<Icon name="photo" size={28} />{/if}</span>
		{/if}
		{#if l.women_only}<span class="flag"><Icon name="gender-female" size={14} />{t('listing.women_only')}</span>{/if}
	</div>
	<div class="body">
		<p class="line1">
			<span class="price num">{money(l.rent_share)} TL<span class="per">{team ? t('card.each') : t('rooms.month')}</span></span>
			{#if l.created_at}<span class="when">{ago(l.created_at)}</span>{/if}
		</p>
		{#if bills}<p class="bills">{bills}{#if l.deposit}{' · '}{t('card.deposit', { n: money(l.deposit) })}{/if}</p>{:else if l.deposit}<p class="bills">{t('card.deposit', { n: money(l.deposit) })}</p>{/if}
		<p class="where"><Icon name="map-pin" size={15} /><span>{l.neighborhood ? `${l.neighborhood}, ${l.district}` : l.district}{#if l.university}{' · '}{l.commute_min ? t('listing.commute', { min: l.commute_min, uni: l.university }) : t('listing.near_uni', { uni: l.university })}{/if}</span></p>
		{#if stop}<p class="where"><Icon name="train" size={15} /><span>{t(`near.${stop.kind}` as Key, { min: stop.min })}</span></p>{/if}
		<p class="where"><Icon name="calendar" size={15} /><span>{t(team ? 'card.move' : 'card.free', { date: date(l.move_in, { day: 'numeric', month: 'short' }) })}</span></p>
		<p class="tags">
			{#if team}
				<span class="chip ok"><Icon name="check" size={14} />{t('ikamet.team')}</span>
			{:else}
				<span class="chip {ik === 'lease' ? 'ok' : ik === 'taahhut' ? 'mid' : 'no'}">
					{#if ik !== 'no'}<Icon name="check" size={14} />{/if}{t(`chip.${ik}` as Key)}
				</span>
			{/if}
		</p>
		{#if l.host}
			<p class="meta">
				<span class="who"><span class="av" aria-hidden="true">{l.host.first_name.slice(0, 1).toUpperCase()}</span>{l.host.first_name}{#if l.host.phone_verified}<Icon name="check" size={14} />{/if}</span>
				{#if l.requests}<span>{l.requests === 1 ? t('card.req_one') : t('card.req_n', { n: l.requests })}</span>{/if}
			</p>
		{/if}
		{#if misses.length}
			<p class="miss">{misses.map((m) => t(`find.miss.${m}` as Key)).join(' · ')}</p>
		{/if}
	</div>
</a>

<style>
	.room {
		display: block;
		text-decoration: none;
		color: inherit;
		border-radius: var(--r-photo);
		transition: translate 250ms var(--ease);
	}
	@media (hover: hover) {
		.room:hover {
			translate: 0 -2px;
		}
	}
	.ph {
		position: relative;
		aspect-ratio: 4 / 3;
		border-radius: var(--r-photo);
		overflow: hidden;
	}
	/* A phone list has no row to line up with, so a missing photo takes less room there. */
	@media (max-width: 639px) {
		.ph.nophoto {
			aspect-ratio: 16 / 7;
		}
	}
	.ph img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: scale 400ms var(--ease);
	}
	.room:hover .ph img {
		scale: 1.03;
	}
	.none {
		display: grid;
		place-items: center;
		align-content: center;
		gap: 8px;
		height: 100%;
		padding: 0 20px;
		color: var(--ink-2);
		text-align: center;
	}
	.none strong {
		color: var(--ink);
		font-size: 1.0625rem;
		line-height: 1.3;
	}
	.badge,
	.flag {
		position: absolute;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 3px 9px;
		border-radius: 999px;
		font-size: 0.75rem;
		font-weight: 700;
	}
	.badge {
		right: 10px;
		bottom: 10px;
		background: rgb(21 23 26 / 0.72);
		color: #fff;
	}
	.flag {
		left: 10px;
		top: 10px;
		background: var(--bg);
		color: var(--accent);
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.18);
	}
	.body {
		padding-top: 12px;
		display: grid;
		gap: 3px;
	}
	.line1 {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
	}
	.price {
		font-size: 1.125rem;
		font-weight: 700;
		letter-spacing: -0.01em;
	}
	.per {
		font-weight: 400;
		font-size: 0.875rem;
		color: var(--ink-2);
		margin-left: 3px;
	}
	.when {
		color: var(--ink-2);
		font-size: 0.8125rem;
		white-space: nowrap;
	}
	.bills {
		font-size: 0.875rem;
		color: var(--ink-2);
		margin-bottom: 4px;
	}
	.where {
		display: flex;
		gap: 6px;
		align-items: flex-start;
		font-size: 0.9375rem;
		color: var(--ink);
	}
	.where :global(svg) {
		flex: none;
		margin-top: 3px;
		color: var(--ink-2);
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 8px;
	}
	.meta {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		margin-top: 10px;
		padding-top: 10px;
		border-top: 1px solid var(--line);
		font-size: 0.8125rem;
		color: var(--ink-2);
	}
	.who {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--ink);
		font-weight: 600;
	}
	.who :global(svg) {
		color: var(--ok);
	}
	.av {
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: var(--accent-bg);
		color: var(--accent);
		display: inline-grid;
		place-items: center;
		font-size: 0.6875rem;
		font-weight: 700;
	}
	.miss {
		margin-top: 6px;
		font-size: 0.875rem;
		color: var(--mid);
		font-weight: 600;
	}
</style>

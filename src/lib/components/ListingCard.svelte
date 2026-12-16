<script lang="ts">
	import Icon from './Icon.svelte';
	import { t, money, date, ago } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	type Card = {
		id: string;
		kind: 'room' | 'team';
		district: string;
		neighborhood: string | null;
		university: string | null;
		commute_min: number | null;
		rent_share: number;
		move_in: string;
		ikamet: 'lease' | 'taahhut' | 'no' | null;
		women_only: number;
		team_size: number | null;
		created_at: string;
		photos: { file: string }[];
	};
	let { l, fit = [], misses = [] }: { l: Card; fit?: { key: Key; params?: Record<string, string | number> }[]; misses?: string[] } = $props();
	const photo = $derived(l.photos[0]?.file);
</script>

<a class="card lc" href="/r/{l.id}">
	{#if photo}
		<img src="/media/{photo}-s.webp" alt={t('listing.photo_alt', { n: 1, district: l.district })} loading="lazy" decoding="async" width="640" height="420" />
	{:else if l.kind === 'team'}
		<div class="ph team"><Icon name="users" size={30} /></div>
	{/if}
	<div class="body">
		<p class="rent"><span class="num">{money(l.rent_share)} TL</span> <span class="muted small">{l.kind === 'room' ? t('listing.your_share') : t('listing.budget_each')}</span></p>
		<p class="where">
			{l.kind === 'room' ? t('listing.room_in', { district: l.district }) : t('listing.team_in', { n: l.team_size ?? 2, district: l.district })}{#if l.university}<span class="muted">{' · '}{l.commute_min ? t('listing.commute', { min: l.commute_min, uni: l.university }) : t('listing.near_uni', { uni: l.university })}</span>{/if}
		</p>
		<div class="row tags">
			{#if l.kind === 'room' && l.ikamet}
				<span class="chip" class:ok={l.ikamet !== 'no'} class:bad={l.ikamet === 'no'}>{t(`ikamet.${l.ikamet}`)}</span>
			{:else if l.kind === 'team'}
				<span class="chip ok">{t('ikamet.team')}</span>
			{/if}
			{#if l.women_only}<span class="chip women">{t('listing.women_only')}</span>{/if}
			<span class="chip"><Icon name="calendar" size={14} />{t('listing.from', { date: date(l.move_in) })}</span>
		</div>
		{#if fit.length || misses.length}
			<ul class="fit">
				{#each misses as m (m)}<li class="miss">{t(`find.miss.${m}` as Key)}</li>{/each}
				{#each fit as f (f.key)}<li class:clash={/clash|over/.test(f.key)}>{t(f.key, f.params)}</li>{/each}
			</ul>
		{/if}
		<p class="muted small">{t('listing.posted', { ago: ago(l.created_at) })}</p>
	</div>
</a>

<style>
	.lc {
		padding: 0;
		overflow: hidden;
	}
	img,
	.ph {
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 10;
		object-fit: cover;
		background: var(--paper-2);
	}
	.ph {
		display: grid;
		place-items: center;
		color: var(--ink-3);
		aspect-ratio: 16 / 6;
	}
	.body {
		padding: 14px 16px 16px;
		display: grid;
		gap: 8px;
	}
	.rent .num {
		font-variant-numeric: lining-nums proportional-nums;
		font-feature-settings: normal;
		font-size: 1.5rem;
		font-weight: 800;
	}
	.where {
		font-weight: 600;
	}
	.tags {
		gap: 6px;
	}
	.fit {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 4px;
		font-size: 0.9rem;
	}
	.fit li::before {
		content: '';
		display: inline-block;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--ok);
		margin-right: 8px;
		vertical-align: middle;
	}
	.fit li.clash::before,
	.fit li.miss::before {
		background: var(--act);
	}
</style>

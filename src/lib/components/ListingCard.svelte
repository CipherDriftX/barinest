<script lang="ts">
	import Icon from './Icon.svelte';
	import { t, money, date, ago } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	type Card = {
		id: string;
		district: string;
		rent_share: number;
		move_in: string;
		ikamet: 'lease' | 'taahhut' | 'no' | null;
		women_only: number;
		created_at: string;
		photos: { file: string; w?: number; h?: number }[];
	};
	let { l, misses = [], eager = false }: { l: Card; misses?: string[]; eager?: boolean } = $props();
	const photo = $derived(l.photos[0]?.file);
	const ik = $derived(l.ikamet ?? 'no');
</script>

<!-- One link per room, like a listing in Airbnb or Divar: photo, price, place, the ikamet answer. -->
<a class="room" href="/r/{l.id}">
	<div class="ph">
		{#if photo}
			<img
				src="/media/{photo}-s.webp"
				alt={t('listing.photo_alt', { n: 1, district: l.district })}
				loading={eager ? 'eager' : 'lazy'}
				fetchpriority={eager ? 'high' : undefined}
				decoding="async"
				width="640"
				height="480"
			/>
		{:else}
			<span class="none"><Icon name="photo" size={28} /></span>
		{/if}
	</div>
	<div class="line1">
		<p class="price num">{money(l.rent_share)} TL <span>{t('rooms.month')}</span></p>
		<p class="when">{ago(l.created_at)}</p>
	</div>
	<p class="where">{t('listing.room_in', { district: l.district })}{' · '}{t('listing.from', { date: date(l.move_in, { day: 'numeric', month: 'short' }) })}</p>
	<p class="tags">
		<span class="chip {ik === 'lease' ? 'ok' : ik === 'taahhut' ? 'mid' : 'no'}">
			{#if ik !== 'no'}<Icon name="check" size={14} />{/if}{t(`chip.${ik}` as Key)}
		</span>
		{#if l.women_only}<span class="chip"><Icon name="gender-female" size={14} />{t('listing.women_only')}</span>{/if}
	</p>
	{#if misses.length}
		<p class="miss">{misses.map((m) => t(`find.miss.${m}` as Key)).join(' · ')}</p>
	{/if}
</a>

<style>
	.room {
		display: block;
		text-decoration: none;
		color: inherit;
	}
	.ph {
		aspect-ratio: 4 / 3;
		border-radius: var(--r-photo);
		overflow: hidden;
		background: var(--bg-2);
	}
	.ph img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: scale 300ms var(--ease);
	}
	.room:hover .ph img {
		scale: 1.02;
	}
	.none {
		display: grid;
		place-items: center;
		height: 100%;
		color: var(--ink-2);
	}
	.line1 {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		margin-top: 10px;
	}
	.price {
		font-size: 1.125rem;
		font-weight: 700;
	}
	.price span {
		font-weight: 400;
		font-size: 0.9375rem;
		color: var(--ink-2);
	}
	.when {
		color: var(--ink-2);
		font-size: 0.8125rem;
		white-space: nowrap;
	}
	.where {
		color: var(--ink-2);
		font-size: 0.9375rem;
		margin-top: 2px;
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 8px;
	}
	.miss {
		margin-top: 6px;
		font-size: 0.875rem;
		color: var(--mid);
		font-weight: 600;
	}
</style>

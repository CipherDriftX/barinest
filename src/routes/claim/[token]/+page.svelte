<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import { t, money, date } from '#lib/t.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	const r = $derived(form?.gone ? null : data.room);
</script>

<svelte:head>
	<title>{t('claim.h1')} · BARINEST</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="wrap page stack">
	{#if r}
		<h1>{t('claim.h1')}</h1>
		<p class="lede">{t('claim.lede')}</p>
		<article class="card room" data-testid="claim-room">
			{#if r.photo}<img src="/media/{r.photo}-s.webp" alt={t('listing.photo_alt', { n: 1, district: r.district })} />{/if}
			<div class="stack-s">
				<p class="where"><strong>{r.kind === 'room' ? t('listing.room_in', { district: r.district }) : t('kind.team')}</strong></p>
				<p class="muted">{money(r.rent_share)} TL {t('common.per_month')} · {t('card.free', { date: date(r.move_in, { day: 'numeric', month: 'short' }) })}{#if r.women_only} · {t('listing.women_only')}{/if}</p>
			</div>
		</article>
		{#if data.signedIn}
			<form method="POST" use:enhance>
				<button class="btn primary block" data-testid="claim">{t('claim.cta')}</button>
			</form>
		{:else}
			<a class="btn primary block" href={data.login} data-testid="claim">{t('claim.cta')}</a>
		{/if}
		<p class="muted small">{t('claim.after')}</p>
	{:else}
		<h1>{t('claim.gone_h')}</h1>
		<p role="alert"><Icon name="alert-triangle" size={18} /> {t('claim.gone_body', { days: data.days })}</p>
		<p><a class="btn block" href="/">{t('claim.home')}</a></p>
	{/if}
</div>

<style>
	.room {
		display: grid;
		gap: 12px;
	}
	.room img {
		width: 100%;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		border-radius: 10px;
	}
</style>

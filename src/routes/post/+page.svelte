<script lang="ts">
	import PostForm, { type Draft } from '#lib/components/PostForm.svelte';
	import ClaimLink from '#lib/components/ClaimLink.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { t, money, date } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	let draft = $state<Draft | undefined>();
	const ikKey = (k: string) => (k === 'lease' ? 'chip.lease' : k === 'taahhut' ? 'chip.taahhut' : k === 'no' ? 'chip.no' : null);
	const num = (s: string) => Number(s.replace(/\D/g, '')) || 0;
	const team = $derived((form && 'values' in form && form.values?.kind ? form.values.kind : data.kind) === 'team');
</script>

<svelte:head><title>{team ? t('post.h1_team') : t('post.h1_room')} · BARINEST</title></svelte:head>

<div class="wrap wide page">
	<div class="cols">
		<div class="main">
			{#if form && 'claim' in form && form.claim}
				<h1>{t('claim.made_h')}</h1>
				<p class="lede">{t('claim.made_body', { days: data.claimDays })}</p>
				<ClaimLink url={form.claim.url} />
				<p><a class="link" href="/post?for=owner" data-sveltekit-reload>{t('claim.another')}</a> · <a class="link" href="/ops?tab=claims">{t('ops.claims')}</a></p>
			{:else}
				{#if !data.forOwner}
					<nav class="seg kind" aria-label={t('post.kind')}>
						<a href="/post" class="choice" class:on={!team} aria-current={!team ? 'page' : undefined} data-sveltekit-reload>{t('post.kind_room')}</a>
						<a href="/post?kind=team" class="choice" class:on={team} aria-current={team ? 'page' : undefined} data-sveltekit-reload data-testid="kind-team">{t('post.kind_team')}</a>
					</nav>
				{/if}
				<h1>{team ? t('post.h1_team') : t('post.h1_room')}</h1>
				{#if data.forOwner}<p class="notice" role="status">{t('post.for_owner')}</p>{:else}<p class="lede">{team ? t('post.lede_team') : t('post.lede')}{#if data.groups}{' '}<strong data-testid="share-promise">{t(data.groups === 1 ? 'share.groups_one' : 'share.groups', { n: data.groups })}</strong>{/if}</p>{/if}
				<PostForm districts={data.districts} universities={data.universities} values={form && 'values' in form ? form.values : {}} errors={form && 'errors' in form ? form.errors : {}} closedWarn={form && 'closedWarn' in form ? form.closedWarn : false} kind={team ? 'team' : 'room'} bind:draft />
			{/if}
		</div>
		<!-- Desktop only: what happens after posting, next to the form. -->
		<aside class="how" aria-labelledby="how-h">
			{#if !team}
			<p class="pv-k">{t('post.preview')}</p>
			<div class="pv" aria-hidden="true">
				<div class="pv-ph">{#if draft?.photo}<img src={draft.photo} alt="" />{:else}<Icon name="photo" size={26} />{/if}{#if draft && draft.photos > 1}<span class="pv-n">{draft.photos}</span>{/if}{#if draft?.women}<span class="pv-w">{t('listing.women_only')}</span>{/if}</div>
				<p class="pv-price">{draft && num(draft.rent) ? `${money(num(draft.rent))} TL` : '— TL'}<span>{t('rooms.month')}</span></p>
				<p class="pv-sub">{draft?.bills === 'included' ? t('card.bills_in') : draft && num(draft.billsEst) ? t('card.bills_plus', { n: money(num(draft.billsEst)) }) : ''}</p>
				<p class="pv-where">{draft?.district ? t('listing.room_in', { district: draft.district }) : t('post.preview_area')}{#if draft?.moveIn}{' · '}{t('card.free', { date: date(draft.moveIn, { day: 'numeric', month: 'short' }) })}{/if}</p>
				{#if draft && ikKey(draft.ikamet)}<span class="chip {draft.ikamet === 'lease' ? 'ok' : draft.ikamet === 'taahhut' ? 'mid' : 'no'}">{t(ikKey(draft.ikamet) as Key)}</span>{:else}<span class="chip">{t('post.preview_ik')}</span>{/if}
			</div>
			{/if}
			<h2 id="how-h">{t('post.how_h')}</h2>
			<ol>
				<li><span class="n">1</span><span><strong>{t('post.how_1')}</strong><small>{t('post.how_1_sub')}</small></span></li>
				<li><span class="n">2</span><span><strong>{t('post.how_2')}</strong><small>{t('post.how_2_sub')}</small></span></li>
				<li><span class="n">3</span><span><strong>{t('post.how_3')}</strong><small>{t('post.how_3_sub')}</small></span></li>
			</ol>
			<p class="free"><Icon name="check" size={16} />{t('post.how_free')}</p>
		</aside>
	</div>
</div>

<style>
	h1 {
		margin-top: 8px;
	}
	.kind {
		display: flex;
		gap: 8px;
		margin-bottom: 16px;
	}
	.kind a {
		flex: 1;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		padding: 0 12px;
		border: 1px solid var(--field);
		border-radius: var(--r);
		color: var(--ink);
		font-weight: 600;
		text-decoration: none;
		text-align: center;
	}
	.kind a.on {
		border-color: var(--ink);
		box-shadow: inset 0 0 0 1px var(--ink);
	}
	.lede {
		margin: 6px 0 24px;
	}
	.how {
		display: none;
	}
	@media (min-width: 900px) {
		.cols {
			display: grid;
			grid-template-columns: minmax(0, 640px) 340px;
			justify-content: center;
			gap: 56px;
			align-items: start;
		}
		.how {
			display: block;
			position: sticky;
			top: 96px;
			margin-top: 56px;
			padding: 24px;
			border-radius: var(--r-photo);
			background: var(--bg-2);
		}
		.how h2 {
			font-size: 1.0625rem;
			margin: 24px 0 16px;
			padding-top: 20px;
			border-top: 1px solid var(--line);
		}
		.pv-k {
			font-size: 0.8125rem;
			font-weight: 700;
			color: var(--ink-2);
			margin-bottom: 10px;
		}
		.pv {
			background: var(--bg);
			border-radius: var(--r-photo);
			padding: 10px 10px 14px;
			box-shadow: 0 4px 16px rgb(21 23 26 / 0.08);
			display: grid;
			gap: 3px;
		}
		.pv-ph {
			position: relative;
			aspect-ratio: 4 / 3;
			border-radius: 8px;
			background: var(--bg-2);
			display: grid;
			place-items: center;
			color: var(--ink-2);
			overflow: hidden;
			margin-bottom: 8px;
		}
		.pv-ph img {
			width: 100%;
			height: 100%;
			object-fit: cover;
		}
		.pv-n,
		.pv-w {
			position: absolute;
			font-size: 0.6875rem;
			font-weight: 700;
			padding: 2px 8px;
			border-radius: 999px;
		}
		.pv-n {
			right: 8px;
			bottom: 8px;
			background: rgb(21 23 26 / 0.72);
			color: #fff;
		}
		.pv-w {
			left: 8px;
			top: 8px;
			background: var(--bg);
			color: var(--accent);
		}
		.pv-price {
			font-weight: 700;
			font-size: 1.0625rem;
		}
		.pv-price span {
			font-weight: 400;
			font-size: 0.8125rem;
			color: var(--ink-2);
			margin-left: 3px;
		}
		.pv-sub {
			font-size: 0.8125rem;
			color: var(--ink-2);
			min-height: 1em;
		}
		.pv-where {
			font-size: 0.875rem;
			margin-bottom: 6px;
		}
		.pv .chip {
			justify-self: start;
		}
		ol {
			list-style: none;
			margin: 0;
			padding: 0;
			display: grid;
			gap: 12px;
		}
		li {
			display: grid;
			grid-template-columns: 28px 1fr;
			gap: 12px;
		}
		.n {
			width: 28px;
			height: 28px;
			border-radius: 50%;
			background: var(--bg);
			display: grid;
			place-items: center;
			font-weight: 700;
			font-size: 0.875rem;
		}
		/* The panel stays shorter than the screen so the sticky preview is never cut off. */
		li small {
			display: none;
		}
		li {
			align-items: center;
		}
		li strong {
			font-weight: 600;
			font-size: 0.9375rem;
		}
		.free {
			display: flex;
			gap: 6px;
			align-items: center;
			margin-top: 20px;
			padding-top: 16px;
			border-top: 1px solid var(--line);
			font-size: 0.875rem;
			font-weight: 600;
			color: var(--ok);
		}
	}
</style>

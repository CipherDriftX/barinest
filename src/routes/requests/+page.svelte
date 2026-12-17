<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import { t, money, ago } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	// Requests (docs/redesign.md 7.7): rows like a messenger. A request that needs an answer is open,
	// with Accept and Decline; report and block sit in its "more" menu (2 taps, D5).
	let { data }: PageProps = $props();
	const open = $derived(data.received.filter((r) => r.status === 'sent' || r.status === 'seen'));
	const done = $derived(data.received.filter((r) => r.status !== 'sent' && r.status !== 'seen'));
	const hoursSince = (iso: string) => Math.floor((Date.now() - Date.parse(iso.replace(' ', 'T') + 'Z')) / 3_600_000);
	const checks = (p: { phone_verified: boolean; google: boolean; student_verified_at: string | null }) =>
		[p.phone_verified && t('badge.phone'), p.google && t('badge.google'), p.student_verified_at && t('badge.student')].filter(Boolean);
	const chip = (s: string) => (s === 'accepted' ? 'ok' : s === 'declined' || s === 'filled' || s === 'withdrawn' ? 'no' : 'new');
</script>

<svelte:head><title>{t('requests.h1')} · BARINEST</title></svelte:head>

<div class="wrap page">
	<h1>{t('requests.h1')}</h1>
	<nav class="seg tabs" aria-label={t('requests.h1')}>
		<a class="choice" href="/requests?tab=received" aria-current={data.tab === 'received' ? 'page' : undefined}>{t('requests.received')}{#if open.length}<span class="n num">{open.length}</span>{/if}</a>
		<a class="choice" href="/requests?tab=sent" aria-current={data.tab === 'sent' ? 'page' : undefined}>{t('requests.sent')}</a>
	</nav>

	{#if data.tab === 'received'}
		{#if data.received.length === 0}
			<div class="empty">
				<img class="ill-img" src="/img/empty-home.svg" alt="" width="160" height="120" />
				<p>{data.firstListing ? t('requests.empty_host_share') : t('requests.empty_host_none')}</p>
				{#if data.firstListing}<a class="btn primary block" href="/p/{data.firstListing}">{t('requests.share_post')}</a>{:else}<a class="btn primary block" href="/post">{t('rooms.post')}</a>{/if}
			</div>
		{:else}
			<ul class="rows inbox">
				{#each open as r (r.id)}
					<li class="req">
						<div class="head">
							<span class="avatar" aria-hidden="true">{r.from.first_name.slice(0, 1).toUpperCase()}</span>
							<div class="who">
								<p><strong>{r.from.first_name}</strong>{#if r.from.university}<span class="muted">, {r.from.university}</span>{/if}</p>
								<p class="muted small">{t('listing.room_in', { district: r.listing.district })} · {ago(r.created_at)}</p>
							</div>
							<a class="iconbtn" href="/report?r={r.id}" aria-label={t('match.report', { name: r.from.first_name })}><Icon name="flag" size={20} /></a>
							<details class="menu">
								<summary aria-label={t('requests.more', { name: r.from.first_name })}><Icon name="dots" size={22} /></summary>
								<div class="pop">
									<form method="POST" action="?/block" use:enhance>
										<input type="hidden" name="id" value={r.id} />
										<button class="rowlink">{t('match.block', { name: r.from.first_name })}</button>
									</form>
								</div>
							</details>
						</div>
						{#if checks(r.from).length}<p class="check"><Icon name="check" size={16} />{checks(r.from).join(' · ')}</p>{/if}
						<p class="intro">{r.intro}</p>
						{#if hoursSince(r.created_at) >= 48}<p class="chip mid">{t('requests.waiting', { n: hoursSince(r.created_at) })}</p>{/if}
						<div class="answer">
							<form method="POST" action="?/accept" use:enhance>
								<input type="hidden" name="id" value={r.id} />
								<button class="btn primary block">{t('requests.accept')}</button>
							</form>
							<form method="POST" action="?/decline" use:enhance>
								<input type="hidden" name="id" value={r.id} />
								<button class="btn block">{t('requests.decline')}</button>
							</form>
						</div>
					</li>
				{/each}
				{#each done as r (r.id)}
					<li>
						<a class="rowlink" href={r.status === 'accepted' ? `/match/${r.id}` : `/r/${r.listing.id}`}>
							<span class="avatar" aria-hidden="true">{r.from.first_name.slice(0, 1).toUpperCase()}</span>
							<span class="grow"><strong>{r.from.first_name}</strong><span class="muted small line">{t('listing.room_in', { district: r.listing.district })} · {ago(r.created_at)}</span></span>
							<span class="chip {chip(r.status)}">{t(`requests.status.${r.status}` as Key)}</span>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	{:else if data.sent.length === 0}
		<div class="empty">
			<img class="ill-img" src="/img/empty-home.svg" alt="" width="160" height="120" />
			<p>{t('requests.empty_seeker')}</p>
			<a class="btn primary block" href="/">{t('room.other_rooms')}</a>
		</div>
	{:else}
		<ul class="rows inbox">
			{#each data.sent as r (r.id)}
				<li>
					<a class="rowlink" href={r.status === 'accepted' ? `/match/${r.id}` : `/r/${r.listing.id}`}>
						<span class="avatar" aria-hidden="true"><Icon name="home" size={22} /></span>
						<span class="grow"><strong>{t('listing.room_in', { district: r.listing.district })}</strong><span class="muted small line">{money(r.listing.rent_share)} TL · {ago(r.created_at)}</span><span class="state {r.status}">{t(`sent.${r.status}` as Key)}</span></span>
						<span class="chip {chip(r.status)}">{t(`requests.status.${r.status}` as Key)}</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	h1 {
		margin: 8px 0 16px;
	}
	.tabs {
		margin-bottom: 8px;
	}
	.tabs a {
		text-decoration: none;
		gap: 6px;
	}
	.tabs a[aria-current='page'] {
		background: var(--bg);
		color: var(--ink);
		box-shadow: 0 1px 3px rgb(21 23 26 / 0.18);
	}
	.n {
		background: var(--accent);
		color: var(--on-accent);
		border-radius: 999px;
		min-width: 20px;
		height: 20px;
		font-size: 0.75rem;
		display: inline-grid;
		place-items: center;
		padding: 0 6px;
	}
	.req {
		padding: 16px 0;
		display: grid;
		gap: 10px;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.who {
		flex: 1;
		min-width: 0;
	}
	.intro {
		white-space: pre-line;
	}
	.answer {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.answer form {
		margin: 0;
	}
	.menu {
		position: relative;
	}
	.menu summary {
		list-style: none;
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		cursor: pointer;
		color: var(--ink-2);
	}
	.menu summary::-webkit-details-marker {
		display: none;
	}
	.menu[open] summary {
		background: var(--bg-2);
	}
	.pop {
		position: absolute;
		right: 0;
		top: 48px;
		z-index: 5;
		min-width: 220px;
		padding: 4px 16px;
		background: var(--bg);
		border-radius: var(--r);
		box-shadow: 0 8px 28px rgb(0 0 0 / 0.18), 0 0 0 1px var(--line);
	}
	.pop form {
		margin: 0;
	}
	.iconbtn {
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: var(--ink-2);
	}
	.iconbtn:hover {
		background: var(--bg-2);
		color: var(--bad);
	}
	.grow {
		display: grid;
	}
	.state {
		font-size: 0.875rem;
		margin-top: 2px;
		color: var(--ink-2);
	}
	.state.accepted {
		color: var(--ok);
		font-weight: 600;
	}
	.line {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.empty {
		margin-top: 32px;
		display: grid;
		gap: 12px;
		justify-items: start;
	}
	.ill-img {
		width: 140px;
		height: auto;
	}
	.ill {
		width: 56px;
		height: 56px;
		border-radius: 50%;
		background: var(--bg-2);
		display: grid;
		place-items: center;
	}
</style>

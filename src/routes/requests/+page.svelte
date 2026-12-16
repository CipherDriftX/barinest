<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import { t, money, ago } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const hoursSince = (iso: string) => Math.floor((Date.now() - Date.parse(iso.replace(' ', 'T') + 'Z')) / 3_600_000);
</script>

<div class="wrap">
	<h1 class="h">{t('requests.h1')}</h1>
	<nav class="tabbar" aria-label={t('requests.h1')}>
		<a href="/requests?tab=received" aria-current={data.tab === 'received' ? 'page' : undefined}>{t('requests.received')}{#if data.received.filter((r) => r.status === 'sent' || r.status === 'seen').length}<span class="num count">{data.received.filter((r) => r.status === 'sent' || r.status === 'seen').length}</span>{/if}</a>
		<a href="/requests?tab=sent" aria-current={data.tab === 'sent' ? 'page' : undefined}>{t('requests.sent')}</a>
	</nav>

	{#if data.tab === 'received'}
		{#if data.received.length === 0}
			<div class="empty stack">
				<p>{data.shares ? t('requests.empty_host', { n: data.shares }) : t('requests.empty_host_none')}</p>
				{#if data.firstListing}<a class="btn primary block" href="/p/{data.firstListing}">{t('requests.share_post')}</a>{:else}<a class="btn primary block" href="/post">{t('nav.post')}</a>{/if}
			</div>
		{:else}
			<ul class="list">
				{#each data.received as r (r.id)}
					<li class="card req">
						<div class="who">
							<span class="av" aria-hidden="true">{r.from.first_name.slice(0, 1).toUpperCase()}</span>
							<div>
								<strong>{r.from.first_name}</strong>{#if r.from.university}<span class="muted">, {r.from.university}</span>{/if}
								<p class="muted small">{t('requests.for', { kind: t(`kind.${r.listing.kind}`), district: r.listing.district })} · {ago(r.created_at)}</p>
							</div>
						</div>
						<div class="row">
							<span class="stamp"><Icon name="phone-check" size={14} />{t('badge.phone')}</span>
							{#if r.from.student_verified_at}<span class="stamp"><Icon name="school" size={14} />{t('badge.student')}</span>{/if}
						</div>
						<p class="intro">{r.intro}</p>
						{#if r.fit.length}
							<ul class="fit">{#each r.fit as f (f.key)}<li class:clash={/clash|over/.test(f.key)}>{t(f.key, f.params)}</li>{/each}</ul>
						{/if}
						<div class="row safety">
							<a class="link" href="/report?r={r.id}"><Icon name="flag" size={16} />{t('match.report', { name: r.from.first_name })}</a>
							<form method="POST" action="?/block" use:enhance><input type="hidden" name="id" value={r.id} /><button class="link">{t('match.block', { name: r.from.first_name })}</button></form>
						</div>
						{#if r.status === 'sent' || r.status === 'seen'}
							{#if hoursSince(r.created_at) >= 48}<p class="chip warn">{t('requests.waiting', { n: hoursSince(r.created_at) })}</p>{/if}
							<form method="POST" action="?/accept" use:enhance>
								<input type="hidden" name="id" value={r.id} />
								<button class="btn primary block">{t('requests.accept')}</button>
							</form>
							<details>
								<summary class="link">{t('requests.decline')}</summary>
								<form method="POST" action="?/decline" class="stack decline" use:enhance>
									<input type="hidden" name="id" value={r.id} />
									<fieldset class="field">
										<legend>{t('requests.decline_reason')}</legend>
										<div class="choices">
											{#each ['', 'filled_soon', 'not_fit', 'other_person'] as reason (reason)}
												<label class="choice"><input type="radio" name="reason" value={reason} checked={reason === ''} />{t((reason ? `requests.reason_${reason}` : 'requests.reason_none') as Key)}</label>
											{/each}
										</div>
									</fieldset>
									<button class="btn secondary block">{t('requests.decline')}</button>
								</form>
							</details>
						{:else}
							<div class="row">
								<span class="chip" class:ok={r.status === 'accepted'}>{t(`requests.status.${r.status}` as Key)}</span>
								{#if r.status === 'accepted'}<a class="link" href="/match/{r.id}">{t('requests.open_match')}</a>{/if}
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	{:else if data.sent.length === 0}
		<div class="empty stack">
			<p>{t('requests.empty_seeker')}</p>
			<a class="btn primary block" href="/find">{t('requests.find')}</a>
		</div>
	{:else}
		<ul class="list">
			{#each data.sent as r (r.id)}
				<li class="card sent">
					<a href="/r/{r.listing.id}"><strong>{t('requests.to', { kind: t(`kind.${r.listing.kind}`), district: r.listing.district, rent: money(r.listing.rent_share) })}</strong></a>
					<p class="muted small">{ago(r.created_at)}</p>
					<div class="row">
						<span class="chip" class:ok={r.status === 'accepted'} class:bad={r.status === 'declined' || r.status === 'filled'}>{t(`requests.status.${r.status}` as Key)}</span>
						{#if r.status === 'accepted'}<a class="btn primary" href="/match/{r.id}">{t('requests.open_match')}</a>{/if}
						{#if r.status === 'declined' || r.status === 'filled'}<a class="link" href="/find">{t('listing.similar')}</a>{/if}
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.h {
		padding: 14px 0 10px;
	}
	.tabbar {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 4px;
		padding: 4px;
		background: var(--paper-2);
		border-radius: var(--r-m);
		margin-bottom: 16px;
	}
	.tabbar a {
		min-height: 44px;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		border-radius: 10px;
		text-decoration: none;
		font-weight: 650;
		color: var(--ink-2);
	}
	.tabbar a[aria-current='page'] {
		background: var(--card);
		color: var(--ink);
		box-shadow: var(--shadow);
	}
	.count {
		background: var(--act);
		color: var(--act-ink);
		border-radius: 999px;
		padding: 0 7px;
		font-size: 0.8rem;
	}
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 14px;
	}
	.req,
	.sent {
		display: grid;
		gap: 12px;
	}
	.who {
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
	.intro {
		white-space: pre-line;
		font-size: 1.02rem;
	}
	.safety {
		gap: 14px;
		font-size: 0.9rem;
	}
	.fit {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 4px;
		font-weight: 600;
		font-size: 0.92rem;
	}
	.fit li::before {
		content: '';
		display: inline-block;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--ok);
		margin-right: 8px;
	}
	.fit li.clash::before {
		background: var(--act);
	}
	summary {
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.decline {
		margin-top: 8px;
	}
	.empty {
		padding: 24px 0;
		--gap: 16px;
	}
</style>

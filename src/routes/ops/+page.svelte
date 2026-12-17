<script lang="ts">
	import { enhance } from '$app/forms';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import ClaimLink from '#lib/components/ClaimLink.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { t, ago, money, date } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	const tabs = [
		['queue', 'ops.queue'],
		['claims', 'ops.claims'],
		['targets', 'ops.targets'],
		['verify', 'ops.verify'],
		['reports', 'ops.reports'],
		['numbers', 'ops.numbers'],
		...(data.dev ? [['outbox', 'ops.outbox']] : [])
	] as [string, Key][];
</script>

<div class="wrap wide stack page">
	<h1>{t('ops.h1')}</h1>
	<nav class="row tabs" aria-label={t('ops.h1')}>
		{#each tabs as [id, key] (id)}<a href="/ops?tab={id}" aria-current={data.tab === id ? 'page' : undefined}>{t(key)}</a>{/each}
	</nav>

	{#if data.tab === 'queue'}
		<p class="muted small">{t('ops.fa_off')}</p>
		{#if data.targets.length === 0}
			<p class="notice">{t('ops.no_targets')} <a href="/ops?tab=targets">{t('ops.add_target')}</a></p>
		{:else if data.queue.length === 0}
			<p class="muted">{t('ops.no_queue_listings')}</p>
		{:else}
			{#each data.queue as l (l.id)}
				<section class="card stack">
					<h2><a href="/r/{l.id}">{l.kind === 'room' ? t('listing.room_in', { district: l.district }) : t('kind.team')}</a> <span class="muted small">{ago(l.created_at)}</span></h2>
					<div class="grid">
						{#each l.targets as tg (tg.id)}
							<div class="tg" class:done={tg.posted_at}>
								<p><Icon name={tg.kind === 'whatsapp' ? 'whatsapp' : 'share'} size={16} /> <strong>{tg.name}</strong></p>
								<pre>{tg.text}</pre>
								<div class="row">
									<CopyButton text={tg.text} />
									{#if tg.posted_at}
										<span class="chip ok"><Icon name="check" size={14} />{t('ops.posted')} {ago(tg.posted_at)}</span>
									{:else}
										<form method="POST" action="?/posted" use:enhance><input type="hidden" name="listing" value={l.id} /><input type="hidden" name="target" value={tg.id} /><button class="btn secondary">{t('ops.mark_posted')}</button></form>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				</section>
			{/each}
		{/if}
	{:else if data.tab === 'claims'}
		<p><a class="btn primary" href="/post?for=owner"><Icon name="plus" size={18} />{t('ops.post_for_owner')}</a></p>
		{#if data.claims.length === 0}
			<p class="muted">{t('ops.claims_none')}</p>
		{/if}
		{#each data.claims as c (c.id)}
			<section class="card stack" data-testid="pending-claim">
				<h2>{c.kind === 'room' ? t('listing.room_in', { district: c.district }) : t('kind.team')} <span class="muted small">{money(c.rent_share)} TL · {ago(c.created_at)}</span></h2>
				<p class="muted small">{c.expired ? t('ops.claim_expired') : t('ops.claim_until', { date: date(c.claim_expires) })}</p>
				{#if form?.renewed?.id === c.id}
					<ClaimLink url={form.renewed.url} />
				{:else}
					<form method="POST" action="?/renew" use:enhance><input type="hidden" name="listing" value={c.id} /><button class="btn secondary">{t('ops.new_link')}</button></form>
				{/if}
			</section>
		{/each}
	{:else if data.tab === 'targets'}
		<form method="POST" action="?/target" class="card row" use:enhance>
			<input name="name" type="text" placeholder={t('ops.target_name')} aria-label={t('ops.target_name')} required />
			<select name="kind" aria-label={t('ops.target_kind')}><option value="whatsapp">WhatsApp</option><option value="telegram">Telegram</option><option value="other">Other</option></select>
			<select name="lang" aria-label={t('ops.target_lang')}><option value="en">EN</option><option value="tr">TR</option></select>
			<button class="btn primary">{t('ops.add_target')}</button>
		</form>
		<ul class="plain">{#each data.targets as tg (tg.id)}<li><strong>{tg.name}</strong> · {tg.kind} · {tg.lang.toUpperCase()} · <code>?g={tg.code}</code></li>{/each}</ul>
	{:else if data.tab === 'verify'}
		<h2>{t('ops.verify')}</h2>
		{#if data.docs.length === 0}<p class="muted">{t('ops.no_docs')}</p>{/if}
		{#each data.docs as d (d.id)}
			<form method="POST" action="?/doc" class="card stack doc" use:enhance>
				<p><strong>{d.first_name}</strong> ({d.gender}) · {d.university ?? '-'} · {ago(d.created_at)}</p>
				<img src="/ops/doc/{d.id}" alt="" />
				<input type="hidden" name="id" value={d.id} />
				<div class="field"><label for="c{d.id}">{t('ops.check_label')}</label><input id="c{d.id}" name="check" type="text" value="Student certificate checked by a person" /></div>
				<label class="choice"><input type="checkbox" name="gender_checked" value="1" />{t('ops.gender_checked')}</label>
				<div class="row"><button class="btn primary" name="decision" value="approve">{t('ops.approve')}</button><button class="btn secondary" name="decision" value="reject">{t('ops.reject')}</button></div>
			</form>
		{/each}
		<h2>{t('badge.video')}</h2>
		<ul class="plain">
			{#each data.video as v (v.id)}
				<li><a href="/r/{v.id}">{v.district}</a> · {ago(v.created_at)} <form method="POST" action="?/video" use:enhance class="inline"><input type="hidden" name="id" value={v.id} /><button class="btn secondary">{t('ops.video_done')}</button></form></li>
			{/each}
		</ul>
	{:else if data.tab === 'reports'}
		{#if data.reports.length === 0}<p class="muted">{t('ops.no_reports')}</p>{/if}
		{#each data.reports as r (r.id)}
			<form method="POST" action="?/report" class="card stack" use:enhance>
				<p><strong>{t(`report.reason.${r.reason}` as Key)}</strong> · {ago(r.created_at)}</p>
				<p>{#if r.listing_id}<a href="/r/{r.listing_id}">{r.district}</a>{/if} {#if r.user_name}· {r.user_name}{/if}</p>
				{#if r.note}<p class="note">{r.note}</p>{/if}
				<input type="hidden" name="id" value={r.id} />
				<div class="row">
					<button class="btn secondary" name="action" value="warned">{t('ops.warn')}</button>
					<button class="btn secondary" name="action" value="hidden">{t('ops.hide')}</button>
					<button class="btn primary" name="action" value="banned">{t('ops.ban')}</button>
					<button class="link" name="action" value="dismissed">{t('ops.dismiss')}</button>
				</div>
			</form>
		{/each}
	{:else if data.tab === 'numbers' && data.numbers}
		{@const n = data.numbers}
		<dl class="facts card">
			<dt>{t('ops.numbers')}</dt><dd class="num">{n.listings_active} / {n.listings_total}</dd>
			<dt>{t('status.requests')}</dt><dd class="num">{n.requests}</dd>
			<dt>{t('match.h1')}</dt><dd class="num">{n.matches}</dd>
			<dt>{t('found.h1')}</dt><dd class="num">{n.found_matched} / {n.found}</dd>
			<dt>{t('ops.time_first')}</dt><dd class="num">{n.median_first_h ?? '-'}</dd>
			<dt>Users</dt><dd class="num">{n.users}</dd>
		</dl>
		<h2>{t('ops.by_university')}</h2>
		<ul class="plain">{#each n.by_university as r (r.k)}<li>{r.k}: <span class="num">{r.n}</span></li>{/each}</ul>
		<h2>{t('ops.by_group')}</h2>
		<ul class="plain">{#each n.by_group as r (r.k)}<li>{r.k}: <span class="num">{r.n}</span></li>{/each}</ul>
	{:else if data.tab === 'outbox'}
		<table>
			<thead><tr><th>#</th><th>channel</th><th>to</th><th>kind</th><th>body</th><th>status</th></tr></thead>
			<tbody>{#each data.outbox as o (o.id)}<tr><td>{o.id}</td><td>{o.channel}</td><td>{o.to_addr}</td><td>{o.kind}</td><td class="body">{o.body}</td><td>{o.status}</td></tr>{/each}</tbody>
		</table>
	{/if}
</div>

<style>
	.page {
		padding-top: 14px;
		--gap: 14px;
	}
	.tabs a {
		padding: 10px 12px;
		min-height: 44px;
		border-radius: var(--r-s);
		text-decoration: none;
		font-weight: 650;
	}
	.tabs a[aria-current='page'] {
		background: var(--ink);
		color: var(--paper);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
		gap: 12px;
	}
	.tg {
		padding: 12px;
		border: 1px solid var(--line);
		border-radius: var(--r-m);
		display: grid;
		gap: 8px;
	}
	.tg.done {
		opacity: 0.7;
	}
	pre {
		margin: 0;
		white-space: pre-wrap;
		font: 0.85rem/1.45 var(--body);
		background: var(--paper);
		padding: 10px;
		border-radius: var(--r-s);
	}
	.doc img {
		max-width: 520px;
		border-radius: var(--r-m);
	}
	.plain {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.inline {
		display: inline;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.85rem;
	}
	td,
	th {
		text-align: left;
		padding: 6px;
		border-bottom: 1px solid var(--line);
		vertical-align: top;
	}
	.body {
		white-space: pre-wrap;
		max-width: 420px;
	}
	.note {
		white-space: pre-line;
	}
</style>

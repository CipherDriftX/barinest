<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import { t, date, ago } from '#lib/t.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let lang = $state<'en' | 'tr'>('en');
	const text = $derived(data.posts[lang]);
	const filled = $derived(data.listing.status === 'filled');
</script>

<div class="wrap stack page">
	<h1>{t('status.h1')}</h1>
	{#if filled}
		<div class="notice info"><Icon name="check" />{t('status.filled')}<form method="POST" action="?/reopen"><button class="link">{t('status.reopen')}</button></form></div>
	{/if}

	<section class="card post-card" aria-labelledby="ready-h">
		<h2 id="ready-h">{t('status.ready_text')}</h2>
		<p class="hint">{t('status.ready_hint')}</p>
		<div class="seg langs" role="radiogroup" aria-label={t('me.language')}>
			<label class="choice"><input type="radio" bind:group={lang} value="en" />{t('status.text_en')}</label>
			<label class="choice"><input type="radio" bind:group={lang} value="tr" />{t('status.text_tr')}</label>
		</div>
		<pre class="text" data-testid="post-text">{text}</pre>
		<div class="row">
			<CopyButton {text} cls="btn primary" />
			<a class="btn secondary" href="https://wa.me/?text={encodeURIComponent(text)}" target="_blank" rel="noopener"><Icon name="whatsapp" size={18} />{t('common.share_whatsapp')}</a>
		</div>
	</section>

	<section class="nums">
		<div class="card stat">
			<p class="n num">{data.shares.length}</p>
			<p>{t('status.shared_in')}</p>
		</div>
		<div class="card stat">
			<p class="n num">{data.views.total}</p>
			<p>{t('status.views')}</p>
		</div>
		<a class="card stat" href="/requests">
			<p class="n num">{data.requests.total}</p>
			<p>{t('status.requests')}</p>
		</a>
	</section>
	<p class="hint">{t('status.views_note')}</p>

	<section class="card">
		<h2>{t('status.shared_in')}</h2>
		{#if data.shares.length}
			<ul class="plain">{#each data.shares as s (s.code)}<li><Icon name={s.kind === 'whatsapp' ? 'whatsapp' : 'share'} size={18} /><span>{s.name}</span><span class="muted small">{ago(s.posted_at)}</span></li>{/each}</ul>
		{:else}
			<p class="muted">{t('status.shared_none')}</p>
		{/if}
	</section>

	<section class="card">
		<h2>{t('status.timeline')}</h2>
		<ol class="timeline">
			{#each data.timeline as e, i (i)}
				<li><span class="muted small">{date(e.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span><span>{t(e.key, { name: e.name })}</span></li>
			{/each}
		</ol>
	</section>

	<div class="stack end">
		<a class="btn secondary block" href="/r/{data.listing.id}">{t('status.view_listing')}</a>
		<a class="btn secondary block" href="/p/{data.listing.id}/edit">{t('status.edit')}</a>
		{#if !filled}<a class="btn secondary block" href="/found?l={data.listing.id}"><Icon name="check" size={18} />{t('status.mark_filled')}</a>{/if}
	</div>
</div>

<style>
	.page {
		padding-top: 14px;
		--gap: 14px;
	}
	.post-card {
		display: grid;
		gap: 12px;
		border-color: var(--act);
	}
	.langs {
		max-width: 260px;
	}
	.text {
		margin: 0;
		white-space: pre-wrap;
		word-break: break-word;
		font: 500 0.98rem/1.5 var(--body);
		padding: 14px;
		background: var(--paper);
		border-radius: var(--r-m);
	}
	.nums {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
	}
	.stat {
		padding: 14px 10px;
		text-align: center;
		text-decoration: none;
	}
	.stat .n {
		font-size: 1.9rem;
		font-weight: 850;
		line-height: 1;
	}
	.stat p:last-child {
		font-size: 0.85rem;
		color: var(--ink-3);
		margin-top: 4px;
	}
	.plain,
	.timeline {
		list-style: none;
		margin: 10px 0 0;
		padding: 0;
		display: grid;
		gap: 10px;
	}
	.plain li {
		display: flex;
		gap: 10px;
		align-items: center;
	}
	.plain li span:nth-child(2) {
		flex: 1;
	}
	.timeline li {
		display: grid;
		grid-template-columns: 110px 1fr;
		gap: 10px;
	}
	.end {
		--gap: 8px;
	}
</style>

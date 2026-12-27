<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import { t, money } from '#lib/t.ts';
	import type { PageProps } from './$types';

	// Your room (docs/redesign.md 7.6): the ready group post and one way to share it.
	let { data }: PageProps = $props();
	let lang = $state<'en' | 'tr'>('en');
	const text = $derived(data.posts[lang]);
	const l = $derived(data.listing);
	const filled = $derived(l.status === 'filled');
	const team = $derived(l.kind === 'team');
</script>

<svelte:head><title>{team ? t('status.h1_team') : t('status.h1')} · BARINEST</title></svelte:head>

<div class="wrap page">
	<h1 class="title">
		{#if filled}{team ? t('listing.filled_team_h') : t('status.filled_h')}{:else}<Icon name="check" size={26} />{team ? t('status.live_team') : data.isNew ? t('status.live_new') : t('status.live')}{/if}
	</h1>

	<a class="summary" href="/r/{l.id}">
		{#if l.photo}<img src="/media/{l.photo}-s.webp" alt="" width="72" height="72" />{:else}<span class="ph"><Icon name={team ? 'users' : 'photo'} size={22} /></span>{/if}
		<span class="grow">
			<strong>{team ? t('listing.team_in', { n: l.team_size ?? 2, district: l.district }) : t('listing.room_in', { district: l.district })}</strong>
			<span class="muted">{money(l.rent_share)} TL{' · '}{t('status.views_n', { n: data.views })}</span>
		</span>
		<Icon name="chevron-right" size={20} />
	</a>

	{#if filled}
		<form method="POST" action="?/reopen"><button class="btn block">{t('status.reopen')}</button></form>
	{:else}
		<section class="share" aria-labelledby="share-h">
			<div class="share-top">
				<h2 id="share-h">{t('status.share_h')}</h2>
				<div class="seg langs" role="radiogroup" aria-label={t('me.language')}>
					<label class="choice"><input type="radio" bind:group={lang} value="en" />EN</label>
					<label class="choice"><input type="radio" bind:group={lang} value="tr" />TR</label>
				</div>
			</div>
			<pre class="text" data-testid="post-text">{text}</pre>
			<a class="btn primary block" href="https://wa.me/?text={encodeURIComponent(text)}" target="_blank" rel="noopener"><Icon name="whatsapp" size={20} />{t('common.share_whatsapp')}</a>
			<CopyButton {text} label={t('status.copy_text')} cls="btn block" />
			{#if data.shares.length}
				<p class="shared"><Icon name="check" size={16} /><span>{t('status.shared_by_us')} {#each data.shares as name, i (i)}<strong>{name}</strong>{i < data.shares.length - 1 ? ', ' : ''}{/each}</span></p>
			{:else if data.groups}
				<p class="hint">{t('status.ready_n', { n: data.groups })}</p>
			{/if}
		</section>
	{/if}

	<ul class="rows links">
		<li>
			<a class="rowlink" href="/messages">
				<Icon name="message-circle" size={22} /><span class="grow">{t('status.requests_row')}</span>
				<span class="end">{#if data.chats.unread}<span class="chip new">{t('status.new_n', { n: data.chats.unread })}</span>{:else}{data.chats.total}{/if}<Icon name="chevron-right" size={18} /></span>
			</a>
		</li>
		<li><a class="rowlink" href="/p/{l.id}/edit"><Icon name="file-certificate" size={22} /><span class="grow">{t('status.edit')}</span><span class="end"><Icon name="chevron-right" size={18} /></span></a></li>
		{#if !filled}
			<li>
				<form method="POST" action="?/filled">
					<button class="rowlink"><Icon name="check" size={22} /><span class="grow">{t('status.mark_filled')}</span><span class="end"><Icon name="chevron-right" size={18} /></span></button>
				</form>
			</li>
		{/if}
	</ul>
</div>

<style>
	.title {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 8px;
	}
	.title :global(svg) {
		color: var(--ok);
	}
	.summary {
		display: flex;
		align-items: center;
		gap: 14px;
		margin: 20px 0 24px;
		text-decoration: none;
	}
	.summary img,
	.ph {
		width: 72px;
		height: 72px;
		border-radius: var(--r);
		object-fit: cover;
		background: var(--bg-2);
		flex: none;
		display: grid;
		place-items: center;
	}
	.grow {
		flex: 1;
		display: grid;
	}
	.share {
		display: grid;
		gap: 12px;
	}
	.share-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.langs {
		width: 120px;
	}
	.langs .choice {
		min-height: 36px;
		padding: 4px 8px;
	}
	.text {
		margin: 0;
		padding: 14px;
		border-radius: var(--r);
		background: var(--bg-2);
		font: 0.9375rem/1.55 var(--font);
		white-space: pre-wrap;
		word-break: break-word;
	}
	.shared {
		display: flex;
		gap: 6px;
		font-size: 0.9375rem;
		color: var(--ink-2);
	}
	.shared :global(svg) {
		flex: none;
		margin-top: 3px;
		color: var(--ok);
	}
	.shared strong {
		color: var(--ink);
		font-weight: 600;
	}
	.links {
		margin-top: 28px;
		border-top: 1px solid var(--line);
	}
	.links form {
		margin: 0;
	}
</style>

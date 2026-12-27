<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import { t, when, placeTitle } from '#lib/t.ts';
	import type { LayoutProps } from './$types';

	// Messages (docs/pages.md P9): one list of chats, newest first. A phone shows the list or one chat;
	// a desktop shows the list on the left and the open chat on the right.
	let { data, children }: LayoutProps = $props();
	const openId = $derived(page.params.id);
	const last = (c: (typeof data.chats)[number]) => {
		if (c.last.kind === 'number') return c.matched ? t('chat.wa_shared') : c.last.mine ? t('chat.wa_asked') : t('chat.wa_asks', { name: c.first_name });
		return c.last.mine ? t('chat.you', { text: c.last.body }) : c.last.body;
	};
</script>

<svelte:head><title>{t('chat.h1')} · BARINEST</title></svelte:head>

{#if data.chats.length === 0 && !openId}
	<div class="wrap page">
		<h1>{t('chat.h1')}</h1>
		<div class="empty">
			<img src="/img/empty-home.svg" alt="" width="160" height="120" />
			<p>{data.myListing ? t('chat.empty_host') : t('chat.empty_seeker')}</p>
			{#if data.myListing}<a class="btn primary" href="/p/{data.myListing}">{t('chat.empty_host_go')}</a>{:else}<a class="btn primary" href="/">{t('room.other_rooms')}</a>{/if}
		</div>
	</div>
{:else}
	<div class="panes" class:reading={openId}>
		<section class="list" aria-label={t('chat.h1')}>
			<svelte:element this={openId ? 'h2' : 'h1'} class="h">{t('chat.h1')}</svelte:element>
			<ul class="rows">
				{#each data.chats as c (c.id)}
					<li>
						<a href="/messages/{c.id}" class:unread={c.unread} aria-current={c.id === openId ? 'page' : undefined} data-testid="chat-row">
							{#if c.listing.photo}<img class="ph" src="/media/{c.listing.photo}-s.webp" alt="" width="56" height="56" loading="lazy" />{:else}<span class="ph none"><Icon name={c.listing.kind === 'team' ? 'users' : 'home'} size={24} /></span>{/if}
							<span class="body">
								<span class="top"><strong>{c.first_name}</strong><time datetime={c.last.at}>{when(c.last.at)}</time></span>
								<span class="room">{placeTitle(c.listing)}{#if c.listing.filled}{' · '}{t('chat.taken')}{/if}</span>
								<span class="line"><span class="last" dir="auto">{last(c)}</span>{#if c.unread}<span class="chip new">{t('chat.new')}</span>{/if}</span>
							</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
		<div class="pane">{@render children()}</div>
	</div>
{/if}

<style>
	.empty {
		margin-top: 24px;
		display: grid;
		gap: 16px;
		justify-items: start;
	}
	.empty img {
		width: 140px;
		height: auto;
	}
	.list {
		padding: 8px var(--gutter) 0;
	}
	.h {
		margin: 8px 0;
		font-size: 1.625rem;
		letter-spacing: -0.01em;
	}
	.rows a {
		display: grid;
		grid-template-columns: 56px 1fr;
		gap: 12px;
		padding: 12px 0;
		text-decoration: none;
	}
	.ph {
		width: 56px;
		height: 56px;
		border-radius: var(--r);
		object-fit: cover;
		background: var(--bg-2);
	}
	.none {
		display: grid;
		place-items: center;
		color: var(--ink-2);
	}
	.body {
		min-width: 0;
		display: grid;
		align-content: center;
		line-height: 1.35;
	}
	.top,
	.line {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px;
		min-width: 0;
	}
	.line {
		align-items: center;
	}
	time,
	.room {
		font-size: 0.8125rem;
		color: var(--ink-2);
	}
	time {
		flex: none;
	}
	.room,
	.last,
	.top strong {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		min-width: 0;
	}
	.top strong {
		font-weight: 600;
	}
	.last {
		flex: 1;
		font-size: 0.9375rem;
		color: var(--ink-2);
		text-align: start;
	}
	.unread strong {
		font-weight: 700;
	}
	.unread .last {
		color: var(--ink);
		font-weight: 600;
	}
	.line .chip {
		flex: none;
		padding: 1px 8px;
	}
	@media (max-width: 899px) {
		.reading .list,
		.panes:not(.reading) .pane {
			display: none;
		}
	}
	@media (min-width: 900px) {
		.panes {
			display: grid;
			grid-template-columns: 360px minmax(0, 1fr);
			max-width: 1200px;
			margin: 0 auto;
			height: calc(100dvh - 73px);
		}
		.list {
			overflow-y: auto;
			padding: 16px 12px 16px var(--gutter);
			border-right: 1px solid var(--line);
		}
		.h {
			margin: 8px 12px 12px;
		}
		.rows > li + li {
			border-top: 0;
		}
		.rows a {
			padding: 10px 12px;
			border-radius: var(--r);
		}
		.rows a:hover {
			background: var(--bg-2);
		}
		.rows a[aria-current='page'] {
			background: var(--bg-3);
		}
		.pane {
			min-height: 0;
			display: grid;
		}
	}
</style>

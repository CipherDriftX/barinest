<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import Icon from '#lib/components/Icon.svelte';
	import { t, money, placeTitle, clock, day } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	// One chat (docs/pages.md P9b): the person, the room it is about, the messages, the WhatsApp step
	// and the message field. Every form works without JS; with JS a message shows at once.
	let { data, form }: PageProps = $props();
	const c = $derived(data.chat);
	const id = $derived(c.id);
	const name = $derived(c.other.first_name);
	const checks = $derived([c.other.phone_verified && t('badge.phone'), c.other.google && t('badge.google'), c.other.student && t('badge.student')].filter(Boolean));
	const lastMine = $derived(c.messages.findLast((m) => m.mine)?.id);
	// The first number is an ask; the second one completes the swap.
	const asked = $derived(c.messages.find((m) => m.kind === 'number')?.id);
	const full = $derived(c.left === 0);

	// A refused message comes back into the field: without JS, the server's answer carries it.
	let text = $state<string>(untrack(() => (form && 'text' in form ? (form.text ?? '') : '')));
	let sending = $state<string[]>([]);
	let failed = $state<string | null>(null);
	const problem = $derived(failed ?? (form && 'error' in form ? form.error : null));
	const problemText = $derived(
		problem === 'number' ? t('chat.err_number') : problem === 'slow' ? t('chat.err_slow') : problem === 'wait' ? t('chat.wait_full', { name }) : problem === 'offline' ? t('chat.err_send') : null
	);

	// News: ask every 4 s, every 15 s after a quiet minute, never while the tab is hidden.
	$effect(() => {
		const chatId = id;
		let timer: ReturnType<typeof setTimeout>;
		let quiet = 0;
		let over = false;
		async function ask() {
			clearTimeout(timer);
			if (document.visibilityState === 'visible') {
				try {
					const r = await fetch(`/messages/${chatId}/pulse`);
					const { stamp } = await r.json();
					if (over) return;
					quiet++;
					if (stamp !== data.chat.stamp) {
						quiet = 0;
						await invalidateAll();
					}
				} catch {
					// Offline: the next round asks again.
				}
			}
			if (!over) timer = setTimeout(ask, quiet > 15 ? 15_000 : 4_000);
		}
		const back = () => {
			if (document.visibilityState !== 'visible') return;
			quiet = 0;
			void ask();
		};
		timer = setTimeout(ask, 4_000);
		document.addEventListener('visibilitychange', back);
		return () => {
			over = true;
			clearTimeout(timer);
			document.removeEventListener('visibilitychange', back);
		};
	});

	// On a phone the keyboard covers the bottom of the page: fit the chat to what is left visible.
	let box = $state<HTMLElement>();
	$effect(() => {
		const v = window.visualViewport;
		if (!v || !box) return;
		const fit = () => {
			box?.style.setProperty('--h', `${v.height}px`);
			box?.style.setProperty('--y', `${v.offsetTop}px`);
		};
		fit();
		v.addEventListener('resize', fit);
		v.addEventListener('scroll', fit);
		return () => {
			v.removeEventListener('resize', fit);
			v.removeEventListener('scroll', fit);
		};
	});

	let field = $state<HTMLTextAreaElement>();
	function keys(e: KeyboardEvent) {
		// Enter sends with a real keyboard; on a phone it makes a new line.
		if (e.key !== 'Enter' || e.shiftKey || e.isComposing || !matchMedia('(pointer: fine)').matches) return;
		e.preventDefault();
		if (text.trim()) field?.form?.requestSubmit();
	}
</script>

<svelte:head><title>{t('chat.with', { name })} · BARINEST</title></svelte:head>

{#snippet numberForm()}
	<form method="POST" action="?/number" class="wa-form" use:enhance>
		<label for="number">{t('chat.wa_label')}</label>
		<div class="wa-row">
			<input id="number" name="number" type="tel" inputmode="tel" autocomplete="tel" required value={form && 'typed' in form ? form.typed : data.myNumber} aria-invalid={problem === 'phone'} />
			<button class="btn" data-testid="share-number">{t('chat.wa_share')}</button>
		</div>
		{#if problem === 'phone'}<p class="err" role="alert">{t('chat.err_phone')}</p>{/if}
		<p class="hint">{c.number.offered ? t('chat.wa_asks_hint') : t('chat.wa_hint', { name })}</p>
	</form>
{/snippet}

<div class="chat" bind:this={box}>
	<header>
		<a class="iconbtn back" href="/messages" aria-label={t('common.back')}><Icon name="arrow-left" size={22} /></a>
		<span class="avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
		<div class="who">
			<h1>{name}</h1>
			{#if checks.length}<p>{checks.join(' · ')}</p>{/if}
		</div>
		<a class="iconbtn" href="/report?c={c.id}" aria-label={t('match.report', { name })}><Icon name="flag" size={20} /></a>
		<details class="menu">
			<summary class="iconbtn" aria-label={t('chat.more', { name })}><Icon name="dots" size={22} /></summary>
			<div class="pop">
				{#if c.canDecline && !c.closed}<form method="POST" action="?/decline" use:enhance><button class="rowlink">{t('chat.no')}</button></form>{/if}
				<form method="POST" action="?/block"><button class="rowlink bad">{t('match.block', { name })}</button></form>
			</div>
		</details>
	</header>

	<a class="about" href="/r/{c.listing.id}">
		{#if c.listing.photo}<img src="/media/{c.listing.photo}-s.webp" alt="" width="44" height="44" />{:else}<span class="ph"><Icon name={c.listing.kind === 'team' ? 'users' : 'home'} size={20} /></span>{/if}
		<span class="place"><strong>{placeTitle(c.listing)}</strong><span class="num">{money(c.listing.rent_share)} TL {c.listing.kind === 'team' ? t('card.each') : t('rooms.month')}</span></span>
		{#if c.listing.filled}<span class="chip no">{t('chat.taken')}</span>{/if}
		<Icon name="chevron-right" size={18} />
	</a>

	<!-- Reversed, so the newest message is in view from the first paint, without a script. -->
	<div class="scroll">
		<div class="log" role="log" aria-label={t('chat.with', { name })}>
			<p class="safety"><Icon name="shield-check" size={16} /><a href="/safety">{t('chat.safety')}</a></p>
			{#each c.messages as m, i (m.id)}
				{#if i === 0 || day(m.at) !== day(c.messages[i - 1].at)}<p class="day">{day(m.at)}</p>{/if}
				{#if m.kind === 'number'}
					<p class="note"><Icon name="whatsapp" size={16} />{m.id !== asked ? t('chat.wa_shared') : m.mine ? t('chat.wa_asked') : t('chat.wa_asks', { name })}</p>
				{:else}
					<div class="msg" class:mine={m.mine} data-testid="message">
						<p dir="auto">{m.body}</p>
						<span class="meta num">{clock(m.at)}{#if m.id === lastMine && c.seenId >= m.id}{' · '}{t('chat.seen')}{/if}</span>
					</div>
				{/if}
			{/each}
			{#each sending as s, i (i)}
				<div class="msg mine wait"><p dir="auto">{s}</p><span class="meta">{t('chat.sending')}</span></div>
			{/each}
			{#if !c.answered && !c.closed && !full}<p class="note">{data.told ? t('chat.wait_told', { name }) : t('chat.wait', { name })}</p>{/if}
		</div>
	</div>

	{#if c.closed}
		<div class="foot closed">
			<p>{c.closed === 'gone' ? t('chat.closed_gone') : c.iAmHost ? t('chat.closed_me') : t('chat.closed_them', { name })}</p>
			{#if !c.iAmHost}<a class="btn primary block" href="/">{t('room.other_rooms')}</a>{/if}
		</div>
	{:else}
		<div class="foot">
			{#if data.wa}
				<div class="wa both">
					<a class="btn block" href={data.wa} target="_blank" rel="noopener" data-testid="whatsapp"><Icon name="whatsapp" size={20} />{t('chat.wa_go', { name })}</a>
					<p class="hint">{t('chat.wa_typed', { name, phone: c.number.theirs ?? '' })} <a href="/match/{c.id}">{t('chat.wa_next')}</a></p>
				</div>
			{:else if c.number.mine}
				<form method="POST" action="?/take_back" class="wa mine-shared" use:enhance>
					<p>{t('chat.wa_waiting', { name })}</p>
					<button class="link">{t('chat.wa_undo')}</button>
				</form>
			{:else if c.number.offered}
				<div class="wa asks" data-testid="wa-asks">
					<p><Icon name="whatsapp" size={20} /><strong>{t('chat.wa_asks', { name })}</strong></p>
					{@render numberForm()}
				</div>
			{:else}
				<details class="wa" open={problem === 'phone'}>
					<summary><Icon name="whatsapp" size={20} />{t('chat.wa_open')}<Icon name="chevron-down" size={18} /></summary>
					{@render numberForm()}
				</details>
			{/if}

			{#if problemText && !(problem === 'wait' && full)}<p class="err" role="alert">{problemText}</p>{/if}
			{#if full}
				<p class="full">{t('chat.wait_full', { name })}</p>
			{:else}
				<form
					method="POST"
					action="?/send"
					class="write"
					use:enhance={() => {
						const mine = text;
						sending.push(mine);
						text = '';
						failed = null;
						return async ({ result, update }) => {
							if (result.type === 'success') {
								await update({ reset: false });
							} else if (result.type === 'failure' || result.type === 'error') {
								failed = result.type === 'failure' ? String(result.data?.error) : 'offline';
								if (!text) text = mine;
								if (failed === 'closed' || failed === 'not_found' || failed === 'wait') await invalidateAll();
							} else await update();
							sending.splice(sending.indexOf(mine), 1);
						};
					}}
				>
					<textarea bind:this={field} bind:value={text} name="text" rows="1" maxlength={data.maxText} dir="auto" required placeholder={t('chat.write')} aria-label={t('chat.write')} onkeydown={keys}></textarea>
					<button class="btn primary go" aria-label={t('chat.send')} data-testid="send"><Icon name="send" size={20} /></button>
				</form>
			{/if}
		</div>
	{/if}
</div>

<style>
	.chat {
		position: fixed;
		inset: 0 0 auto;
		z-index: 40;
		height: var(--h, 100dvh);
		translate: 0 var(--y, 0);
		display: flex;
		flex-direction: column;
		background: var(--bg);
	}
	header {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 6px 8px;
		min-height: 60px;
	}
	.avatar {
		width: 40px;
		height: 40px;
		font-size: 1rem;
	}
	.who {
		flex: 1;
		min-width: 0;
		line-height: 1.25;
	}
	.who h1 {
		font-size: 1.0625rem;
		font-weight: 700;
	}
	.who h1,
	.who p {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.who p {
		font-size: 0.8125rem;
		color: var(--ink-2);
	}
	.iconbtn {
		width: 44px;
		height: 44px;
		flex: none;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: var(--ink-2);
		cursor: pointer;
		list-style: none;
	}
	.iconbtn::-webkit-details-marker {
		display: none;
	}
	.iconbtn:hover,
	.menu[open] .iconbtn {
		background: var(--bg-2);
		color: var(--ink);
	}
	.menu {
		position: relative;
	}
	.pop {
		position: absolute;
		right: 0;
		top: 48px;
		z-index: 5;
		width: max-content;
		min-width: 220px;
		max-width: 80vw;
		padding: 4px 16px;
		background: var(--bg);
		border-radius: var(--r);
		box-shadow: 0 8px 28px rgb(0 0 0 / 0.18), 0 0 0 1px var(--line);
	}
	.pop form + form {
		border-top: 1px solid var(--line);
	}
	.about {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 8px 16px;
		border-block: 1px solid var(--line);
		text-decoration: none;
		color: inherit;
	}
	.about > :global(svg) {
		color: var(--ink-2);
		flex: none;
	}
	.about img,
	.ph {
		width: 44px;
		height: 44px;
		border-radius: 8px;
		object-fit: cover;
		background: var(--bg-2);
		flex: none;
	}
	.ph {
		display: grid;
		place-items: center;
		color: var(--ink-2);
	}
	.place {
		flex: 1;
		min-width: 0;
		display: grid;
		line-height: 1.3;
		font-size: 0.9375rem;
	}
	.place strong {
		font-weight: 600;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.place span {
		color: var(--ink-2);
		font-size: 0.875rem;
	}
	.scroll {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		display: flex;
		flex-direction: column-reverse;
	}
	.log {
		margin-bottom: auto;
		padding: 12px 16px;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.safety,
	.day,
	.note {
		align-self: center;
		text-align: center;
		font-size: 0.8125rem;
		color: var(--ink-2);
	}
	.safety,
	.note {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.safety :global(svg) {
		color: var(--ok);
		flex: none;
	}
	.day {
		margin: 8px 0 2px;
		font-weight: 600;
	}
	.note {
		margin: 6px 0;
	}
	.msg {
		align-self: flex-start;
		max-width: min(80%, 520px);
		padding: 8px 12px 6px;
		border-radius: 14px 14px 14px 4px;
		background: var(--bg-2);
		line-height: 1.4;
	}
	.msg.mine {
		align-self: flex-end;
		border-radius: 14px 14px 4px 14px;
		background: var(--accent-bg);
	}
	.msg p {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.meta {
		display: block;
		text-align: right;
		font-size: 0.75rem;
		color: var(--ink-2);
	}
	.foot {
		border-top: 1px solid var(--line);
		padding: 0 16px calc(10px + env(safe-area-inset-bottom));
	}
	.closed {
		padding-top: 14px;
		display: grid;
		gap: 12px;
		text-align: center;
		color: var(--ink-2);
	}
	.wa summary {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: 44px;
		font-weight: 600;
		font-size: 0.9375rem;
		cursor: pointer;
		list-style: none;
	}
	.wa summary::-webkit-details-marker {
		display: none;
	}
	.wa summary :global(svg:last-child) {
		color: var(--ink-2);
		transition: rotate 150ms var(--ease);
	}
	.wa[open] summary :global(svg:last-child) {
		rotate: 180deg;
	}
	.wa-form {
		display: grid;
		gap: 6px;
		padding-bottom: 12px;
	}
	.wa-form label {
		font-weight: 600;
		font-size: 0.875rem;
	}
	.wa-row {
		display: flex;
		gap: 8px;
	}
	.wa-row input {
		flex: 1;
		min-width: 0;
	}
	.wa-row .btn {
		flex: none;
		padding-inline: 14px;
	}
	.asks {
		padding-top: 12px;
	}
	.asks > p {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 8px;
	}
	.both {
		padding: 12px 0;
		display: grid;
		gap: 6px;
	}
	.mine-shared {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 8px 0;
		font-size: 0.875rem;
		color: var(--ink-2);
	}
	.mine-shared .link {
		flex: none;
	}
	.write {
		display: flex;
		align-items: flex-end;
		gap: 8px;
	}
	.write textarea {
		flex: 1;
		min-height: 48px;
		max-height: 132px;
		resize: none;
		field-sizing: content;
		border-radius: 24px;
		padding: 12px 16px;
		line-height: 1.4;
	}
	.go {
		flex: none;
		width: 48px;
		padding: 0;
		border-radius: 50%;
	}
	.err {
		padding: 4px 0 8px;
	}
	.full {
		padding: 10px 0 4px;
		text-align: center;
		color: var(--ink-2);
		font-size: 0.9375rem;
	}
	/* Desktop: the chat is the right side of the messages page. */
	@media (min-width: 900px) {
		.chat {
			position: static;
			height: auto;
			min-height: 0;
			translate: none;
		}
		.back {
			display: none;
		}
		header {
			padding: 10px 16px;
		}
		.log {
			padding: 16px 24px;
		}
		.foot {
			padding: 0 24px 16px;
		}
		.wa-form {
			max-width: 460px;
		}
		.both {
			justify-items: start;
		}
		.both .btn {
			width: auto;
		}
		.wa summary {
			justify-content: flex-start;
		}
	}
</style>

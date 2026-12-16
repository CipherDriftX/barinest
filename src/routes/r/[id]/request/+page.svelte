<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { t, money } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	// Send a request (docs/redesign.md 7.3): one prefilled message, one button. No JS: a plain form,
	// so a slow phone never loses what was typed.
	let { data, form }: PageProps = $props();
	const l = $derived(data.listing);
	const blocked = $derived(form?.error ?? data.blocked);
</script>

<svelte:head><title>{t('request.h1', { name: l.host })} · Hamkhooneh</title></svelte:head>

<div class="wrap page">
	{#if form?.sent}
		<section class="done" aria-live="polite">
			<span class="tick"><Icon name="check" size={32} /></span>
			<h1>{t('request.sent_h')}</h1>
			<p class="muted">{t('request.sent_body', { host: l.host })}</p>
			<a class="btn primary block" href="/">{t('room.other_rooms')}</a>
			<a class="btn block" href="/requests?tab=sent">{t('listing.see_request')}</a>
		</section>
	{:else}
		<a class="link back" href="/r/{l.id}"><Icon name="arrow-left" size={18} />{t('listing.room_in', { district: l.district })} · {money(l.rent_share)} TL</a>
		<h1>{t('request.h1', { name: l.host })}</h1>
		{#if blocked && blocked !== 'intro'}
			<div class="blocked">
				<p class="notice bad" role="alert"><Icon name="alert-triangle" size={18} /><span>{t(`request.err_${blocked}` as Key, { max: data.max })}</span></p>
				<a class="btn primary block" href="/">{t('room.other_rooms')}</a>
			</div>
		{:else}
			<form method="POST" class="form with-bar">
				<div class="field">
					<label for="intro">{t('request.intro')}</label>
					<textarea id="intro" name="intro" maxlength="500" rows="6" aria-describedby="intro-hint" aria-invalid={blocked === 'intro'}>{form?.intro ?? data.intro}</textarea>
					<span class="hint" id="intro-hint">{t('request.intro_hint')}</span>
					{#if blocked === 'intro'}<span class="err" role="alert">{t('request.err_intro')}</span>{/if}
				</div>
				<p class="promise"><Icon name="lock" size={18} /><span>{t('request.promise')}</span></p>
				<p class="muted small num">{t('request.left', { n: data.left, max: data.max })}</p>
				<div class="bar">
					<div class="wrap"><button class="btn primary block" data-testid="send-request">{t('request.send')}</button></div>
				</div>
			</form>
		{/if}
	{/if}
</div>

<style>
	.back {
		text-decoration: none;
	}
	h1 {
		margin: 4px 0 20px;
	}
	.form,
	.blocked {
		display: grid;
		gap: 16px;
	}
	.promise {
		display: flex;
		gap: 8px;
		color: var(--ok);
		font-weight: 500;
	}
	.promise :global(svg) {
		flex: none;
		margin-top: 2px;
	}
	.done {
		display: grid;
		gap: 12px;
		padding-top: 32px;
	}
	.done h1 {
		margin: 8px 0 0;
	}
	.done .muted {
		margin-bottom: 12px;
	}
	.tick {
		width: 64px;
		height: 64px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: var(--ok-bg);
		color: var(--ok);
	}
</style>

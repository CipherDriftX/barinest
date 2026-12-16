<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import { t, money } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const l = $derived(data.listing);
	const blocked = $derived(form?.error ?? data.blocked);
	let busy = $state(false);
</script>

<div class="wrap">
	{#if form?.sent}
		<section class="done stack" aria-live="polite">
			<span class="stamp"><Icon name="check" size={16} />{t('request.sent_h')}</span>
			<h1>{t('request.sent_h')}</h1>
			<p>{t('request.sent_body', { host: l.host })}</p>
			<h2>{t('request.sent_next')}</h2>
			<div class="stack">
				<a class="btn primary block" href="/find">{t('requests.find')}</a>
				<a class="btn secondary block" href="/alerts?from={l.id}"><Icon name="bell" size={18} />{t('listing.alerts')}</a>
				<a class="link" href="/requests?tab=sent">{t('listing.see_request')}</a>
			</div>
		</section>
	{:else}
		<a class="link" href="/r/{l.id}"><Icon name="arrow-left" size={18} />{l.kind === 'room' ? t('listing.room_in', { district: l.district }) : t('kind.team')} · {money(l.rent_share)} TL</a>
		<form
			method="POST"
			class="stack sheet"
			use:enhance={() => {
				busy = true;
				return async ({ update }) => {
					await update({ reset: false });
					busy = false;
				};
			}}
		>
			<h1>{t('request.h1', { name: l.host })}</h1>
			{#if blocked && blocked !== 'intro'}
				<div class="notice bad" role="alert"><Icon name="alert-triangle" />{t(`request.err_${blocked}` as Key, { max: data.max })}</div>
				{#if blocked === 'verified_women_only'}<a class="btn secondary block" href="/me#verify">{t('me.verify_upload')}</a>{/if}
				<a class="btn secondary block" href="/find">{t('requests.find')}</a>
			{:else}
				<div class="field">
					<label for="intro">{t('request.intro')}</label>
					<textarea id="intro" name="intro" maxlength="500" rows="6" aria-describedby="intro-hint" aria-invalid={blocked === 'intro'}>{form?.intro ?? data.intro}</textarea>
					<span class="hint" id="intro-hint">{t('request.intro_hint')}</span>
					{#if blocked === 'intro'}<span class="err" role="alert">{t('request.err_intro')}</span>{/if}
				</div>
				<p class="muted num">{t('request.left', { n: data.left, max: data.max })}</p>
				<p class="promise"><Icon name="lock" size={18} />{t('request.promise')}</p>
				<button class="btn primary block" disabled={busy} data-testid="send-request">{t('request.send')}</button>
			{/if}
		</form>
	{/if}
</div>

<style>
	.sheet {
		padding-top: 10px;
		--gap: 16px;
	}
	.done {
		padding-top: 24px;
		--gap: 14px;
	}
	.promise {
		display: flex;
		gap: 10px;
		font-weight: 600;
		color: var(--ok);
	}
	.promise :global(svg) {
		flex: none;
		margin-top: 2px;
	}
</style>

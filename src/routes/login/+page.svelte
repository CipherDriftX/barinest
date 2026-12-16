<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import { t } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const step = $derived(form?.step ?? 'phone');
	const why = $derived(
		data.next.includes('/request') ? 'login.why_request' : data.next.startsWith('/post') ? 'login.why_post' : data.next.startsWith('/alerts') ? 'login.why_alerts' : null
	);
	const err = (e: string | undefined, wait = 0) => (e ? t(`login.err_${e}` as Key, { n: wait }) : '');
	let busy = $state(false);
	let left = $state(0);
	$effect(() => {
		if (form?.step === 'code') {
			left = form.resendIn ?? 30;
			const id = setInterval(() => (left = Math.max(0, left - 1)), 1000);
			return () => clearInterval(id);
		}
	});
	const submit = () => {
		busy = true;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			busy = false;
		};
	};
</script>

<div class="wrap">
	{#if step === 'phone'}
		<form method="POST" action="?/start&next={encodeURIComponent(data.next)}" class="stack sheet" use:enhance={submit} novalidate>
			<h1>{t('login.h1')}</h1>
			{#if why}<p class="lead">{t(why)}</p>{/if}

			<div class="field">
				<label for="phone">{t('login.phone')}</label>
				<input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required value={form?.phone ?? ''} aria-invalid={form?.error === 'phone'} aria-describedby="phone-hint phone-err" />
				<span class="hint" id="phone-hint">{t('login.phone_hint')}</span>
				{#if form?.error === 'phone' || form?.error === 'wait' || form?.error === 'no_channel'}<span class="err" id="phone-err" role="alert">{err(form.error, form.wait)}</span>{/if}
			</div>

			<div class="field">
				<label for="first_name">{t('login.name')}</label>
				<input id="first_name" name="first_name" type="text" autocomplete="given-name" maxlength="40" value={form?.first_name ?? ''} aria-invalid={form?.error === 'name'} aria-describedby="name-hint" />
				<span class="hint" id="name-hint">{t('login.name_hint')} {t('login.existing')}</span>
				{#if form?.error === 'name'}<span class="err" role="alert">{err('name')}</span>{/if}
			</div>

			<fieldset class="field">
				<legend>{t('login.gender')}</legend>
				<div class="seg">
					{#each ['f', 'm', 'x'] as g (g)}
						<label class="choice"><input type="radio" name="gender" value={g} checked={form?.gender === g} />{t(`login.gender_${g}` as Key)}</label>
					{/each}
				</div>
				<span class="hint">{t('login.gender_why')}</span>
				{#if form?.error === 'gender'}<span class="err" role="alert">{err('gender')}</span>{/if}
			</fieldset>

			<p class="promise"><Icon name="lock" size={18} />{t('login.promise')}</p>
			<button class="btn primary block" disabled={busy}><Icon name="whatsapp" size={20} />{t('login.send')}</button>
		</form>
	{:else}
		<form method="POST" action="?/verify&next={encodeURIComponent(data.next)}" class="stack sheet" use:enhance={submit}>
			<h1>{t('login.code_h1')}</h1>
			<p class="lead">{t('login.code_sent', { phone: form?.phone ?? '' })}</p>
			<input type="hidden" name="phone" value={form?.phone} />
			<div class="field">
				<label for="code">{t('login.code')}</label>
				<!-- svelte-ignore a11y_autofocus -->
				<input id="code" class="code num" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" required autofocus aria-invalid={Boolean(form?.error)} />
				{#if form?.error}<span class="err" role="alert">{err(form.error)}</span>{/if}
			</div>
			<button class="btn primary block" disabled={busy}>{t('login.verify')}</button>
			{#if data.devCodes}<p class="notice info small">{t('login.dev_note')}</p>{/if}
		</form>
		<form method="POST" action="?/start&next={encodeURIComponent(data.next)}" class="resend" use:enhance={submit}>
			<input type="hidden" name="phone" value={form?.phone} />
			{#if left > 0}
				<p class="muted small" aria-live="polite">{t('login.resend_in', { n: left })}</p>
			{:else}
				<button class="link">{t('login.resend')}</button>
			{/if}
			<a class="link" href="/login?next={encodeURIComponent(data.next)}">{t('login.change')}</a>
		</form>
	{/if}
</div>

<style>
	.sheet {
		padding-top: 18px;
		--gap: 18px;
	}
	.lead {
		color: var(--ink-2);
	}
	.promise {
		display: flex;
		gap: 10px;
		align-items: flex-start;
		font-weight: 600;
		color: var(--ok);
	}
	.promise :global(svg) {
		flex: none;
		margin-top: 2px;
	}
	.code {
		font-size: 1.8rem;
		letter-spacing: 0.3em;
		text-align: center;
	}
	.resend {
		margin-top: 12px;
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
	}
	.seg {
		grid-auto-flow: row;
		grid-template-columns: 1fr 1fr;
	}
	.seg .choice:last-child {
		grid-column: 1 / -1;
	}
</style>

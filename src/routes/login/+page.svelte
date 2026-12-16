<script lang="ts">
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
	const busy = false;
</script>

<svelte:head>
	<!-- 6 digits typed or pasted: submit, so there is no extra tap (D1). -->
	{@html `<script>document.addEventListener('input',function(e){var c=e.target;if(c&&c.id==='code'&&c.value.replace(/\\D/g,'').length===6&&c.form){c.form.requestSubmit()}})</script>`}
</svelte:head>

<div class="wrap wide lg">
<div class="lg-main">
	{#if step === 'phone'}
		<form method="POST" action="?/start&next={encodeURIComponent(data.next)}" class="stack sheet" novalidate>
			<h1>{t('login.h1')}</h1>
			{#if why}<p class="lead">{t(why)}</p>{/if}

			<div class="field">
				<label for="phone">{t('login.phone')}</label>
				<!-- svelte-ignore a11y_autofocus -->
				<input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="next" autofocus required value={form?.phone ?? ''} aria-invalid={form?.error === 'phone'} aria-describedby="phone-hint phone-err" />
				<span class="hint" id="phone-hint">{t('login.phone_hint')} {t(data.via === 'both' ? 'login.via_both' : data.via === 'telegram' ? 'login.via_telegram' : 'login.via_whatsapp')}</span>
				{#if form?.error === 'phone' || form?.error === 'wait' || form?.error === 'no_channel'}<span class="err" id="phone-err" role="alert">{err(form.error, form.wait)}</span>{/if}
			</div>

			<div class="field">
				<label for="first_name">{t('login.name')}</label>
				<input id="first_name" name="first_name" type="text" autocomplete="given-name" enterkeyhint="done" maxlength="40" value={form?.first_name ?? ''} aria-invalid={form?.error === 'name'} aria-describedby="name-hint" />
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
			<button class="btn primary block" disabled={busy}>{t('login.send')}</button>
		</form>
	{:else}
		<form method="POST" action="?/verify&next={encodeURIComponent(data.next)}" class="stack sheet">
			<h1>{t('login.code_h1')}</h1>
			{#if form?.channel === 'telegram' && form?.tgLink}
				<!-- Telegram confirms the number: open the bot, tap Start, share your number, get the code. -->
				<ol class="tg-steps">
					<li>{t('tg.step1')}</li>
					<li>{t('tg.step2')}</li>
					<li>{t('tg.step3')}</li>
				</ol>
				<a class="btn primary block tg" href={form.tgLink} target="_blank" rel="noopener">{t('tg.open')}</a>
			{:else if form?.channel === 'telegram'}
				<p class="lead">{t('tg.sent', { phone: form?.phone ?? '' })}</p>
			{:else}
				<p class="lead">{t('login.code_sent', { phone: form?.phone ?? '' })}</p>
			{/if}
			<input type="hidden" name="phone" value={form?.phone} />
			<div class="field">
				<label for="code">{t('login.code')}</label>
				<!-- svelte-ignore a11y_autofocus -->
				<input id="code" class="code num" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" required autofocus aria-invalid={Boolean(form?.error)} />
				{#if form?.error}<span class="err" role="alert">{err(form.error, form.wait)}</span>{/if}
			</div>
			<button class="btn primary block" disabled={busy}>{t('login.verify')}</button>
			{#if data.devCodes}<p class="notice info small">{t('login.dev_note')}</p>{/if}
		</form>
		<form method="POST" action="?/start&next={encodeURIComponent(data.next)}" class="resend">
			<input type="hidden" name="phone" value={form?.phone} />
			<input type="hidden" name="from" value="code" />
			<p class="muted small">{t('login.resend_in', { n: form?.resendIn || 30 })}</p>
			<button class="link">{t('login.resend')}</button>
			<a class="link" href="/login?next={encodeURIComponent(data.next)}">{t('login.change')}</a>
		</form>
	{/if}
</div>
<!-- Desktop only: what keeps people safe, next to the form. Phones get a 1 px blank image. -->
<aside class="lg-side" aria-labelledby="side-h">
	<picture>
		<source media="(max-width: 899px)" srcset="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" />
		<img src="/img/istanbul-rooftops-800.webp" srcset="/img/istanbul-rooftops-800.webp 800w, /img/istanbul-rooftops-1400.webp 1400w" sizes="480px" alt={t('img.rooftops')} width="800" height="531" />
	</picture>
	<h2 id="side-h">{t('login.side_h')}</h2>
	<ul>
		<li><Icon name="lock" size={20} />{t('login.side_1')}</li>
		<li><Icon name="gender-female" size={20} />{t('login.side_2')}</li>
		<li><Icon name="flag" size={20} />{t('login.side_3')}</li>
	</ul>
</aside>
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
		font-weight: 500;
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
	.tg-steps {
		margin: 0;
		padding-left: 20px;
		display: grid;
		gap: 6px;
		color: var(--ink-2);
	}
	.tg {
		background: #229ed9;
	}
	.tg:hover {
		background: #1b8bc0;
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
		grid-template-columns: repeat(3, 1fr);
	}
	.lg-side {
		display: none;
	}
	@media (min-width: 900px) {
		.lg {
			display: grid;
			grid-template-columns: minmax(0, 440px) 440px;
			justify-content: center;
			gap: 72px;
			align-items: start;
			padding-top: 24px;
		}
		.lg-side {
			display: block;
			position: sticky;
			top: 104px;
		}
		.lg-side img {
			width: 100%;
			height: 280px;
			object-fit: cover;
			border-radius: 16px;
			background: var(--bg-2);
		}
		.lg-side h2 {
			font-size: 1.0625rem;
			margin: 24px 0 12px;
		}
		.lg-side ul {
			list-style: none;
			margin: 0;
			padding: 0;
			display: grid;
			gap: 12px;
		}
		.lg-side li {
			display: flex;
			gap: 12px;
			align-items: flex-start;
			color: var(--ink-2);
		}
		.lg-side li :global(svg) {
			flex: none;
			color: var(--accent);
			margin-top: 2px;
		}
	}
</style>

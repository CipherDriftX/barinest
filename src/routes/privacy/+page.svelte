<script lang="ts">
	import { t } from '#lib/t.ts';
	import type { PageProps } from './$types';

	// What we keep, why, who else handles it, and how to take it back (KVKK information notice).
	// Every line here must stay true to the code: auth.ts deleteAccount, housekeep.ts, views.ts.
	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{t('privacy.h1')} · BARINEST</title>
	<meta name="description" content={t('privacy.lede')} />
</svelte:head>

<div class="wrap stack page">
	<h1>{t('privacy.h1')}</h1>
	<p class="lede">{t('privacy.lede')}</p>

	<section class="card stack">
		<h2>{t('privacy.keep_h')}</h2>
		<ul>
			<li>{t('privacy.keep_account')}</li>
			<li>{t('privacy.keep_posts')}</li>
			<li>{t('privacy.keep_requests')}</li>
			<li>{t('privacy.keep_docs')}</li>
			<li>{t('privacy.keep_cookie')}</li>
		</ul>
	</section>

	<section class="card stack">
		<h2>{t('privacy.why_h')}</h2>
		<p>{t('privacy.why')}</p>
		<p><strong>{t('privacy.never')}</strong></p>
	</section>

	<section class="card stack">
		<h2>{t('privacy.who_h')}</h2>
		<ul>
			<li>{t('privacy.who_users')}</li>
			<li>{t('privacy.who_vercel')}</li>
			<li>{t('privacy.who_google')}</li>
			<li>{t('privacy.who_send')}</li>
		</ul>
	</section>

	<section class="card stack">
		<h2>{t('privacy.time_h')}</h2>
		<p>{t('privacy.time', { days: data.outboxDays })}</p>
	</section>

	<section class="card stack" id="rights">
		<h2>{t('privacy.rights_h')}</h2>
		<p>{t('privacy.rights_self')} <a href="/me">{t('privacy.rights_me')}</a></p>
		<p>{t('privacy.rights_kvkk')}</p>
		{#if data.contact}<p>{t('privacy.contact')} <a href="mailto:{data.contact}">{data.contact}</a></p>{/if}
		{#if data.controller}<p class="muted">{t('privacy.controller', { name: data.controller })}</p>{/if}
	</section>
</div>

<style>
	.lede {
		color: var(--ink-2);
	}
	ul {
		display: grid;
		gap: 10px;
		padding-left: 20px;
		margin-bottom: 0;
	}
</style>

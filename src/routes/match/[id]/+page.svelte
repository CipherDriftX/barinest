<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { t } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	const ik = $derived(data.kind === 'team' ? 'match.ikamet_team' : (`match.ikamet_${data.ikamet ?? 'no'}` as Key));
</script>

<div class="wrap stack page">
	<header class="hello">
		<div class="pair" aria-hidden="true">
			<span class="av">{data.me.slice(0, 1).toUpperCase()}</span>
			<span class="av other">{data.other.first_name.slice(0, 1).toUpperCase()}</span>
		</div>
		<h1>{t('match.h1')}</h1>
		<p class="lead">{t('match.you_and', { name: data.other.first_name })}{#if data.other.university}<span class="muted">, {data.other.university}</span>{/if}</p>
	</header>

	<a class="btn primary block wa" href={data.wa} target="_blank" rel="noopener" data-testid="whatsapp"><Icon name="whatsapp" size={22} />{t('match.whatsapp', { name: data.other.first_name })}</a>

	{#if data.address}
		<p class="address"><Icon name="map-pin" size={20} /><span><strong>{t('match.address')}</strong><br />{data.address}</span></p>
	{/if}

	<section class="safety" aria-labelledby="safe-h">
		<h2 id="safe-h"><Icon name="shield-check" size={20} />{t('match.safety_h')}</h2>
		<ol>
			<li><strong>{t('match.safety_1')}</strong></li>
			<li>{t('match.safety_2')}</li>
			<li>{t('match.safety_3')}</li>
			<li>{t('match.safety_4')}</li>
		</ol>
	</section>

	<section class="card">
		<h2 class="small-h"><Icon name="file-certificate" size={20} />{t('match.ikamet_h')}</h2>
		<p>{t(ik)}</p>
		<a class="link" href="/ikamet">{t('home.guide_ikamet')}</a>
	</section>

	<div class="stack end">
		<a class="btn secondary block" href="/found?r={data.id}"><Icon name="home" size={18} />{t('match.found')}</a>
		<div class="row">
			<a class="link" href="/report?m={data.id}"><Icon name="flag" size={18} />{t('match.report', { name: data.other.first_name })}</a>
			<form method="POST" action="?/block"><button class="link">{t('match.block', { name: data.other.first_name })}</button></form>
		</div>
	</div>
</div>

<style>
	.page {
		--gap: 18px;
		padding-top: 12px;
	}
	.hello {
		display: grid;
		gap: 8px;
		justify-items: start;
	}
	.pair {
		display: flex;
	}
	.av {
		width: 56px;
		height: 56px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		font: 800 1.4rem/1 var(--display);
		background: var(--paper-2);
		border: 3px solid var(--paper);
	}
	.av.other {
		margin-left: -14px;
		background: var(--act);
		color: var(--act-ink);
	}
	.lead {
		font-size: 1.1rem;
		font-weight: 600;
	}
	.wa {
		min-height: 56px;
		font-size: 1.05rem;
	}
	.address {
		display: flex;
		gap: 10px;
	}
	.address :global(svg) {
		flex: none;
		margin-top: 2px;
	}
	.safety {
		padding: 16px;
		border-radius: var(--r-l);
		border: 1.5px solid var(--warn-line);
		background: var(--warn-bg);
		color: var(--warn-ink);
	}
	.safety h2,
	.small-h {
		display: flex;
		gap: 8px;
		align-items: center;
		margin-bottom: 10px;
	}
	.safety ol {
		margin: 0;
		padding-left: 22px;
		display: grid;
		gap: 8px;
	}
	.card p {
		color: var(--ink-2);
	}
	.end {
		--gap: 6px;
	}
</style>

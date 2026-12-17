<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { t } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	// It's a match (docs/redesign.md 7.8): the number or email arrives here and only here, with
	// one button to WhatsApp or mail, the address, and the few things to check before paying.
	let { data, form }: PageProps = $props();
	const ik = $derived(data.kind === 'team' ? 'match.ikamet_team' : (`match.ikamet_${data.ikamet ?? 'no'}` as Key));
	const moved = $derived(data.movedIn || form?.moved);
</script>

<svelte:head><title>{t('match.h1')} · BARINEST</title></svelte:head>

<div class="wrap page">
	<header class="hello">
		<div class="pair" aria-hidden="true">
			<span class="avatar big">{data.me.slice(0, 1).toUpperCase()}</span>
			<span class="avatar big other">{data.other.first_name.slice(0, 1).toUpperCase()}</span>
		</div>
		<h1>{t('match.h1')}</h1>
		<p class="muted">{t('match.both_yes', { name: data.other.first_name })}{#if data.other.university}{' · '}{data.other.university}{/if}</p>
	</header>

	{#if data.wa}
		<a class="btn primary block wa" href={data.wa} target="_blank" rel="noopener" data-testid="whatsapp"><Icon name="whatsapp" size={22} />{t('match.whatsapp', { name: data.other.first_name })}</a>
	{:else if data.mail}
		<a class="btn primary block wa" href={data.mail.href} data-testid="email"><Icon name="mail" size={22} />{t('match.email', { name: data.other.first_name })}</a>
		<!-- Shown too, for people whose browser opens no mail app. -->
		<p class="address">{data.mail.address}</p>
	{/if}

	<ul class="facts section">
		{#if data.address}
			<li><Icon name="map-pin" size={24} /><span><strong>{t('match.address')}</strong><small>{data.address}</small></span></li>
		{/if}
		<li><Icon name="file-certificate" size={24} /><span><strong>{t('match.ikamet_h')}</strong><small>{t(ik)}</small></span></li>
		<li class="safe">
			<Icon name="shield-check" size={24} />
			<span><strong>{t('match.safety_h')}</strong><small>{t('match.safety_1')} {t('match.safety_2')} {t('match.safety_3')}</small></span>
		</li>
	</ul>

	<ul class="rows end">
		<li>
			{#if moved}
				<p class="rowlink done"><Icon name="check" size={22} /><span class="grow">{t('match.moved_done')}</span></p>
			{:else}
				<form method="POST" action="?/moved"><button class="rowlink"><Icon name="home" size={22} /><span class="grow">{t('match.found')}</span></button></form>
			{/if}
		</li>
		<li><a class="rowlink bad" href="/report?m={data.id}"><Icon name="flag" size={22} /><span class="grow">{t('match.report', { name: data.other.first_name })}</span></a></li>
		<li><form method="POST" action="?/block"><button class="rowlink"><Icon name="x" size={22} /><span class="grow">{t('match.block', { name: data.other.first_name })}</span></button></form></li>
	</ul>
</div>

<style>
	.hello {
		display: grid;
		gap: 6px;
		justify-items: center;
		text-align: center;
		padding: 24px 0 20px;
	}
	.pair {
		display: flex;
		margin-bottom: 8px;
	}
	@keyframes in-left {
		from {
			translate: -18px 0;
			opacity: 0;
		}
	}
	@keyframes in-right {
		from {
			translate: 18px 0;
			opacity: 0;
		}
	}
	.big:first-child {
		animation: in-left 500ms var(--ease) both;
	}
	.big.other {
		animation: in-right 500ms var(--ease) both;
	}
	.big {
		width: 72px;
		height: 72px;
		font-size: 1.75rem;
		border: 3px solid var(--bg);
	}
	.other {
		margin-left: -14px;
		background: var(--accent-bg);
		color: var(--accent);
	}
	.wa {
		margin-bottom: 8px;
	}
	.address {
		text-align: center;
		color: var(--ink-2);
		overflow-wrap: anywhere;
	}
	.facts strong {
		font-weight: 600;
	}
	.safe > :global(svg) {
		color: var(--ok);
	}
	.end {
		border-top: 1px solid var(--line);
	}
	.end form {
		margin: 0;
	}
	.done {
		color: var(--ok);
		font-weight: 600;
	}
</style>

<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { t } from '#lib/t.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	const doors = [
		{ href: '/find', title: 'home.need', sub: 'home.need_sub', icon: 'search' },
		{ href: '/post', title: 'home.have', sub: 'home.have_sub', icon: 'door' },
		{ href: '/post?kind=team', title: 'home.team', sub: 'home.team_sub', icon: 'users' }
	] as const;
</script>

<div class="wrap">
	<section class="hero">
		<h1>{t('home.h1')}</h1>
		<p class="lead">{t('home.lead')}</p>
		{#if data.proof}<p class="proof num">{t('home.proof', { n: data.proof })}</p>{/if}
	</section>

	<nav class="doors" aria-label={t('nav.main')}>
		{#each doors as d, i (d.href)}
			<a class="door" class:first={i === 0} href={d.href}>
				<span class="ic"><Icon name={d.icon} size={24} /></span>
				<span class="txt">
					<strong>{t(d.title)}</strong>
					<span>{t(d.sub)}</span>
				</span>
				<Icon name="chevron-right" size={20} />
			</a>
		{/each}
	</nav>

	<section class="guides">
		<h2 class="h">{t('home.guides')}</h2>
		<a href="/ikamet"><Icon name="file-certificate" />{t('home.guide_ikamet')}</a>
		<a href="/safety"><Icon name="shield-check" />{t('home.guide_safety')}</a>
	</section>
</div>

<style>
	.hero {
		padding: 28px 0 22px;
	}
	.hero h1 {
		font-size: clamp(2rem, 8.6vw, 3.1rem);
		max-width: 15ch;
	}
	.lead {
		margin-top: 14px;
		font-size: 1.08rem;
		color: var(--ink-2);
		max-width: 36ch;
	}
	.proof {
		margin-top: 12px;
		font-weight: 700;
		color: var(--ok);
	}
	.doors {
		display: grid;
		gap: 10px;
	}
	.door {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 18px 16px;
		min-height: 76px;
		border-radius: var(--r-l);
		background: var(--card);
		border: 1.5px solid var(--line);
		text-decoration: none;
		transition:
			transform 180ms var(--ease),
			border-color 180ms var(--ease);
	}
	.door:hover {
		transform: translateY(-2px);
		border-color: var(--line-strong);
	}
	.door:active {
		transform: translateY(0);
	}
	.door.first {
		background: var(--act);
		border-color: var(--act);
		color: var(--act-ink);
	}
	.door.first .txt span {
		color: inherit;
		opacity: 0.88;
	}
	.ic {
		width: 44px;
		height: 44px;
		border-radius: 12px;
		display: grid;
		place-items: center;
		background: var(--paper-2);
		flex: none;
	}
	.door.first .ic {
		background: rgb(255 255 255 / 0.16);
	}
	.txt {
		flex: 1;
		display: grid;
		gap: 2px;
	}
	.txt strong {
		font: 750 1.1rem/1.2 var(--display);
	}
	.txt span {
		font-size: 0.92rem;
		color: var(--ink-3);
	}
	.guides {
		margin-top: 30px;
		display: grid;
		gap: 2px;
	}
	.h {
		font-size: 0.95rem;
		color: var(--ink-3);
		font-family: var(--body);
		font-weight: 650;
		margin-bottom: 6px;
	}
	.guides a {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 48px;
		font-weight: 600;
	}
</style>

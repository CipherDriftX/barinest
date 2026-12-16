<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import { t } from '#lib/t.ts';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
	const tabs = [
		{ href: '/find', key: 'nav.find', icon: 'search' },
		{ href: '/post', key: 'nav.post', icon: 'plus' },
		{ href: '/requests', key: 'nav.requests', icon: 'inbox' },
		{ href: '/me', key: 'nav.me', icon: 'user' }
	] as const;
	const current = (href: string) => page.url.pathname === href || page.url.pathname.startsWith(href + '/');
	const switchHref = $derived(`${page.url.pathname}${page.url.search ? page.url.search + '&' : '?'}lang=${t('lang.other_code')}`);
	const showNav = $derived(Boolean(data.me) && !page.url.pathname.startsWith('/ops'));
</script>

<svelte:head>
	<title>{t('meta.title')}</title>
	<meta name="description" content={t('meta.description')} />
</svelte:head>

<a class="skip" href="#main">{t('skip')}</a>
<div class="shell" class:has-nav={showNav}>
	<header class="top">
		<div class="wrap" class:wide={page.url.pathname.startsWith('/ops')}>
			<a class="brand" href="/" aria-label="Hamkhooneh">
				<svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--act)" /><path d="M8 15.5 16 9l8 6.5V24a1 1 0 0 1-1 1h-4.5v-5.5h-5V25H9a1 1 0 0 1-1-1z" fill="var(--card)" /></svg>
				<span>Hamkhooneh</span>
			</a>
			<a class="lang" href={switchHref} hreflang={t('lang.other_code')} lang={t('lang.other_code')} data-sveltekit-reload>{t('lang.other')}</a>
		</div>
	</header>

	<main id="main">
		{@render children()}
	</main>

	{#if showNav}
		<nav class="tabs" aria-label={t('nav.main')}>
			{#each tabs as tab (tab.href)}
				<a href={tab.href} aria-current={current(tab.href) ? 'page' : undefined}>
					<span class="ic">
						<Icon name={tab.icon} size={22} />
						{#if tab.href === '/requests' && data.pending > 0}<span class="badge num" aria-label={String(data.pending)}>{data.pending}</span>{/if}
					</span>
					<span>{t(tab.key)}</span>
				</a>
			{/each}
		</nav>
	{/if}
</div>

<style>
	.shell {
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
	}
	main {
		flex: 1;
		padding-bottom: 32px;
	}
	.has-nav main {
		padding-bottom: calc(var(--nav-h) + 24px);
	}
	.top {
		padding: 10px 0;
	}
	.top .wrap {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 44px;
	}
	.brand {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		text-decoration: none;
		font: 800 1.15rem/1 var(--display);
		letter-spacing: -0.02em;
		min-height: 44px;
	}
	.lang {
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		padding: 0 4px;
		font-weight: 600;
		color: var(--ink-2);
	}
	.tabs {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 30;
		height: calc(var(--nav-h) + env(safe-area-inset-bottom));
		padding-bottom: env(safe-area-inset-bottom);
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		background: var(--card);
		border-top: 1px solid var(--line);
	}
	.tabs a {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 3px;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--ink-3);
		text-decoration: none;
	}
	.tabs a[aria-current='page'] {
		color: var(--act);
	}
	.ic {
		position: relative;
		display: inline-flex;
	}
	.badge {
		position: absolute;
		top: -6px;
		right: -12px;
		min-width: 18px;
		height: 18px;
		padding: 0 5px;
		border-radius: 9px;
		background: var(--act);
		color: var(--act-ink);
		font-size: 0.7rem;
		font-weight: 800;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}
</style>

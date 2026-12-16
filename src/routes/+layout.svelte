<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import Icon from '#lib/components/Icon.svelte';
	import { t } from '#lib/t.ts';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
	const tabs = [
		{ href: '/', key: 'nav.find', icon: 'search' },
		{ href: '/post', key: 'nav.post', icon: 'plus' },
		{ href: '/requests', key: 'nav.requests', icon: 'inbox' },
		{ href: '/me', key: 'nav.me', icon: 'user' }
	] as const;
	const path = $derived(page.url.pathname);
	const current = (href: string) => (href === '/' ? path === '/' : path === href || path.startsWith(href + '/'));
	const switchHref = $derived(`${path}${page.url.search ? page.url.search + '&' : '?'}lang=${t('lang.other_code')}`);
	// Pages opened from chat links stay bare: the room, its request sheet and login.
	const chatLink = $derived(/^\/r\/[^/]+/.test(path) || path === '/login');
	const showNav = $derived(!chatLink && !path.startsWith('/ops'));
	// The room page draws its own bar over the photo.
	const showTop = $derived(Boolean(page.error) || !/^\/r\/[^/]+\/?$/.test(path));
</script>

<svelte:head>
	<title>{t('meta.title')}</title>
	<meta name="description" content={t('meta.description')} />
</svelte:head>

<a class="skip" href="#main">{t('skip')}</a>
<div class="shell" class:has-nav={showNav}>
	{#if showTop}
		<header class="top">
			<div class="wrap" class:wide={path.startsWith('/ops')}>
				<a class="brand" href="/" aria-label="Hamkhooneh">
					<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--accent)" /><path d="M8 15.5 16 9l8 6.5V24a1 1 0 0 1-1 1h-4.5v-5.5h-5V25H9a1 1 0 0 1-1-1z" fill="var(--bg)" /></svg>
					<span>Hamkhooneh</span>
				</a>
				<a class="lang" href={switchHref} hreflang={t('lang.other_code')} lang={t('lang.other_code')} data-sveltekit-reload>{t('lang.other')}</a>
			</div>
		</header>
	{/if}

	<main id="main">
		{@render children()}
	</main>

	{#if showNav}
		<nav class="tabs" aria-label={t('nav.main')}>
			{#each tabs as tab (tab.href)}
				<a href={tab.href} aria-current={current(tab.href) ? 'page' : undefined}>
					<span class="ic">
						<Icon name={tab.icon} size={24} />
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
		padding-bottom: calc(var(--nav-h) + 32px + env(safe-area-inset-bottom));
	}
	.top {
		position: sticky;
		top: 0;
		z-index: 20;
		background: var(--bg);
	}
	.top .wrap {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 56px;
	}
	.brand {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		text-decoration: none;
		font-weight: 700;
		font-size: 1.125rem;
		letter-spacing: -0.01em;
		min-height: 44px;
	}
	.lang {
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		padding: 0 2px;
		font-weight: 600;
		font-size: 0.9375rem;
		color: var(--ink-2);
		text-decoration: none;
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
		background: var(--bg);
		border-top: 1px solid var(--line);
	}
	.tabs a {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--ink-2);
		text-decoration: none;
	}
	.tabs a[aria-current='page'] {
		color: var(--accent);
	}
	.ic {
		position: relative;
		display: inline-flex;
	}
	.badge {
		position: absolute;
		top: -4px;
		right: -10px;
		min-width: 18px;
		height: 18px;
		padding: 0 5px;
		border-radius: 9px;
		background: var(--accent);
		color: var(--on-accent);
		font-size: 0.6875rem;
		font-weight: 700;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}
</style>

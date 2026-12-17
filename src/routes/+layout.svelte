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
	// Pages opened from chat links stay bare: the room, its request sheet, login and welcome.
	const chatLink = $derived(/^\/r\/[^/]+/.test(path) || path === '/login' || path === '/welcome');
	const showNav = $derived(!chatLink && !path.startsWith('/ops'));
	// On a phone the room page draws its own back and share buttons over the photo, so the
	// header hides there; on a desktop every page keeps the header.
	const roomPage = $derived(!page.error && /^\/r\/[^/]+\/?$/.test(path));
</script>

<svelte:head>
	<title>{t('meta.title')}</title>
	<meta name="description" content={t('meta.description')} />
</svelte:head>

<a class="skip" href="#main">{t('skip')}</a>
<div class="shell" class:has-nav={showNav}>
	<header class="top" class:on-room={roomPage}>
		<div class="wrap wide">
			<a class="brand" href="/" aria-label="BARINEST">
				<img src="/logo/mark.svg" alt="" width="32" height="32" />
				<span class="word">BARINEST</span>
			</a>
			<nav class="desk" aria-label={t('nav.main')}>
				<a href="/" aria-current={current('/') ? 'page' : undefined}>{t('nav.find')}</a>
				<a href="/requests" aria-current={current('/requests') ? 'page' : undefined}>{t('nav.requests')}{#if data.pending > 0}<span class="badge inline num">{data.pending}</span>{/if}</a>
				{#if data.me}
					<a href="/me" aria-current={current('/me') ? 'page' : undefined} class="me"><span class="avatar xs" aria-hidden="true">{data.me.first_name.slice(0, 1).toUpperCase()}</span>{data.me.first_name}</a>
				{:else}
					<a href="/login?next={encodeURIComponent(path)}">{t('common.signin')}</a>
				{/if}
				<a class="btn primary post" href="/post"><Icon name="plus" size={18} />{t('rooms.post')}</a>
			</nav>
			<a class="lang" href={switchHref} hreflang={t('lang.other_code')} lang={t('lang.other_code')} data-sveltekit-reload>{t('lang.other')}</a>
		</div>
	</header>

	<main id="main">
		{@render children()}
	</main>

	<footer class="foot">
		<div class="wrap wide">
			<p><strong>BARINEST</strong>{' · '}{t('foot.line')}</p>
			<p class="links"><a href="/ikamet">{t('me.guide_ikamet')}</a><a href="/safety">{t('me.guide_safety')}</a><a href="/post">{t('rooms.post')}</a></p>
		</div>
		<div class="wrap wide credits">
			<p>{t('foot.photos')} <a href="https://commons.wikimedia.org/wiki/File:Istanbul_skyline_03.jpg" rel="noopener">SegLig</a>, <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>; <a href="https://commons.wikimedia.org/wiki/File:Istanbul_as_seen_from_the_Galata_Tower_(8396801424).jpg" rel="noopener">Jorge Láscar</a>, <a href="https://creativecommons.org/licenses/by/2.0/" rel="noopener">CC BY 2.0</a>. {t('foot.photos_mod')}</p>
		</div>
	</footer>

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
		gap: 24px;
		height: 56px;
	}
	.word {
		letter-spacing: 0.08em;
		font-size: 1rem;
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
		margin-right: auto;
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
	.desk {
		display: none;
	}
	.foot {
		display: none;
	}
	/* Phones: the room page shows its photo edge to edge, with its own buttons on top. */
	@media (max-width: 899px) {
		.top.on-room {
			display: none;
		}
	}
	/* Desktop: a real header with the navigation, a footer, no tab bar. */
	@media (min-width: 900px) {
		.top {
			border-bottom: 1px solid var(--line);
		}
		.top .wrap {
			height: 72px;
		}
		.desk {
			display: flex;
			align-items: center;
			gap: 4px;
		}
		.desk a:not(.btn) {
			display: inline-flex;
			align-items: center;
			gap: 8px;
			min-height: 44px;
			padding: 0 14px;
			border-radius: 999px;
			font-weight: 600;
			font-size: 0.9375rem;
			color: var(--ink-2);
			text-decoration: none;
		}
		.desk a:not(.btn):hover {
			background: var(--bg-2);
			color: var(--ink);
		}
		.desk a[aria-current='page'] {
			color: var(--ink);
		}
		.desk .post {
			white-space: nowrap;
			margin-left: 8px;
			min-height: 44px;
			padding: 10px 18px;
		}
		.desk .me {
			padding-left: 6px !important;
		}
		.avatar.xs {
			width: 30px;
			height: 30px;
			font-size: 0.8125rem;
		}
		.lang {
			order: 3;
		}
		.tabs {
			display: none !important;
		}
		/* The footer follows the content and fills the rest of a tall screen in its own grey,
		   so there is never a white band between the page and the footer. */
		main,
		.has-nav main {
			flex: none;
			padding-bottom: 48px;
		}
		.foot {
			flex: 1;
		}
		.foot {
			display: block;
			border-top: 1px solid var(--line);
			background: var(--bg-2);
			padding: 28px 0;
			font-size: 0.9375rem;
			color: var(--ink-2);
		}
		.foot .wrap {
			display: flex;
			justify-content: space-between;
			gap: 24px;
		}
		.foot strong {
			color: var(--ink);
		}
		.links {
			display: flex;
			gap: 20px;
		}
		.credits {
			margin-top: 14px;
			font-size: 0.75rem;
			color: var(--ink-2);
		}
		.credits a {
			color: inherit;
		}
		.links a {
			text-decoration: none;
		}
		.links a:hover {
			text-decoration: underline;
		}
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
	.badge.inline {
		position: static;
		margin-left: 2px;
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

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
		{ href: '/messages', key: 'nav.messages', icon: 'message-circle' },
		{ href: '/me', key: 'nav.me', icon: 'user' }
	] as const;
	const path = $derived(page.url.pathname);
	// The sign-in page is its own place in the header: "Sign in" is marked there, whatever
	// page sent the person to it (Messages, Post, Me all need an account).
	const signing = $derived(path === '/login' || path === '/welcome');
	const current = (href: string) => !signing && (href === '/' ? path === '/' : path === href || path.startsWith(href + '/'));
	const signinHere = $derived(signing);
	const switchHref = $derived(`${path}${page.url.search ? page.url.search + '&' : '?'}lang=${t('lang.other_code')}`);
	// Pages opened from chat links stay bare: the room, its request sheet, login and welcome.
	const chatLink = $derived(/^\/r\/[^/]+/.test(path) || path === '/login' || path === '/welcome');
	// An open chat has its own header and its message field at the bottom, so on a phone it takes the
	// whole screen; the messages area has no footer.
	const chatPage = $derived(!page.error && /^\/messages\/[^/]+/.test(path));
	const messages = $derived(!page.error && path.startsWith('/messages'));
	const showNav = $derived(!chatLink && !chatPage && !path.startsWith('/ops'));
	// On a phone the room page draws its own back and share buttons over the photo, so the
	// header hides there; on a desktop every page keeps the header.
	const roomPage = $derived(!page.error && /^\/r\/[^/]+\/?$/.test(path));
</script>

<svelte:head>
	<title>{t('meta.title')}</title>
	<meta name="description" content={t('meta.description')} />
</svelte:head>

<a class="skip" href="#main">{t('skip')}</a>
<div class="shell" class:has-nav={showNav} class:messages>
	<header class="top" class:on-room={roomPage || chatPage}>
		<div class="wrap wide">
			<a class="brand" href="/" aria-label="BARINEST">
				<img src="/logo/mark.svg" alt="" width="32" height="32" />
				<span class="word">BARINEST</span>
			</a>
			<nav class="desk" aria-label={t('nav.main')}>
				<a href="/" aria-current={current('/') ? 'page' : undefined}>{t('nav.find')}</a>
				<a href="/messages" aria-current={current('/messages') ? 'page' : undefined}>{t('nav.messages')}{#if data.unread > 0}<span class="badge inline num">{data.unread}</span>{/if}</a>
				{#if data.me}
					<a href="/me" aria-current={current('/me') ? 'page' : undefined} class="me"><span class="avatar xs" aria-hidden="true">{data.me.first_name.slice(0, 1).toUpperCase()}</span>{data.me.first_name}</a>
				{:else}
					<a href={signing ? `${path}${page.url.search}` : `/login?next=${encodeURIComponent(path)}`} aria-current={signinHere ? 'page' : undefined}>{t('common.signin')}</a>
				{/if}
				<a class="btn primary post" href="/post"><Icon name="plus" size={18} />{t('rooms.post')}</a>
			</nav>
			<a class="lang" href={switchHref} hreflang={t('lang.other_code')} lang={t('lang.other_code')} data-sveltekit-reload>{t('lang.other')}</a>
		</div>
	</header>

	<main id="main">
		{@render children()}
	</main>

	{#if !messages}<footer class="foot">
		<div class="wrap wide">
			<div class="f-brand">
				<a class="f-logo" href="/"><img src="/logo/mark.svg" alt="" width="28" height="28" /><strong>BARINEST</strong></a>
				<p>{t('foot.line')}</p>
			</div>
			<nav class="f-cols" aria-label="BARINEST">
				<div><h2>{t('foot.find')}</h2><a href="/">{t('rooms.tab_rooms')}</a><a href="/?kind=team">{t('rooms.tab_teams')}</a></div>
				<div><h2>{t('foot.post')}</h2><a href="/post">{t('rooms.post')}</a><a href="/post?kind=team">{t('teams.start')}</a></div>
				<div><h2>{t('foot.guides')}</h2><a href="/ikamet">{t('me.guide_ikamet')}</a><a href="/safety">{t('me.guide_safety')}</a><a href="/privacy">{t('privacy.link')}</a></div>
			</nav>
		</div>
	</footer>{/if}

	{#if showNav}
		<nav class="tabs" aria-label={t('nav.main')}>
			{#each tabs as tab (tab.href)}
				<a href={tab.href} aria-current={current(tab.href) ? 'page' : undefined}>
					<span class="ic">
						<Icon name={tab.icon} size={24} />
						{#if tab.href === '/messages' && data.unread > 0}<span class="badge num" aria-label={String(data.unread)}>{data.unread}</span>{/if}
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
	/* Phones: the room page shows its photo edge to edge, with its own buttons on top. An open chat
	   has its own header too. */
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
		/* The page you are on: the brand red in a soft pill, like the phone tab bar's red tab. */
		.desk a[aria-current='page'],
		.desk a[aria-current='page']:hover {
			background: var(--accent-bg);
			color: var(--accent);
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
		/* A short page keeps its white space; the footer stays its own height at the bottom. */
		main,
		.has-nav main {
			padding-bottom: 48px;
		}
		.messages main {
			padding-bottom: 0;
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
			gap: 48px;
			padding-top: 28px;
			padding-bottom: 28px;
		}
		.f-logo {
			display: inline-flex;
			align-items: center;
			gap: 10px;
			text-decoration: none;
			color: var(--ink);
			letter-spacing: 0.08em;
		}
		.f-brand p {
			margin-top: 10px;
		}
		.f-cols {
			display: flex;
			gap: 72px;
		}
		.f-cols div {
			display: grid;
			gap: 10px;
			align-content: start;
		}
		.f-cols h2 {
			font-size: 0.8125rem;
			font-weight: 700;
			color: var(--ink);
			margin-bottom: 4px;
		}
		.f-cols a {
			text-decoration: none;
		}
		.f-cols a:hover {
			color: var(--ink);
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

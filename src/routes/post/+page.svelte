<script lang="ts">
	import PostForm from '#lib/components/PostForm.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { t } from '#lib/t.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{t('post.h1_room')} · Hamkhooneh</title></svelte:head>

<div class="wrap wide page">
	<div class="cols">
		<div class="main">
			<h1>{t('post.h1_room')}</h1>
			<p class="lede">{t('post.lede')}</p>
			<PostForm districts={data.districts} universities={data.universities} values={form?.values ?? {}} errors={form?.errors ?? {}} closedWarn={form?.closedWarn ?? false} />
		</div>
		<!-- Desktop only: what happens after posting, next to the form. -->
		<aside class="how" aria-labelledby="how-h">
			<h2 id="how-h">{t('post.how_h')}</h2>
			<ol>
				<li><span class="n">1</span><span><strong>{t('post.how_1')}</strong><small>{t('post.how_1_sub')}</small></span></li>
				<li><span class="n">2</span><span><strong>{t('post.how_2')}</strong><small>{t('post.how_2_sub')}</small></span></li>
				<li><span class="n">3</span><span><strong>{t('post.how_3')}</strong><small>{t('post.how_3_sub')}</small></span></li>
			</ol>
			<p class="free"><Icon name="check" size={16} />{t('post.how_free')}</p>
		</aside>
	</div>
</div>

<style>
	h1 {
		margin-top: 8px;
	}
	.lede {
		margin: 6px 0 24px;
	}
	.how {
		display: none;
	}
	@media (min-width: 900px) {
		.cols {
			display: grid;
			grid-template-columns: minmax(0, 640px) 340px;
			justify-content: space-between;
			gap: 64px;
			align-items: start;
		}
		.how {
			display: block;
			position: sticky;
			top: 104px;
			margin-top: 56px;
			padding: 24px;
			border-radius: var(--r-photo);
			background: var(--bg-2);
		}
		.how h2 {
			font-size: 1.0625rem;
			margin-bottom: 16px;
		}
		ol {
			list-style: none;
			margin: 0;
			padding: 0;
			display: grid;
			gap: 18px;
		}
		li {
			display: grid;
			grid-template-columns: 28px 1fr;
			gap: 12px;
		}
		.n {
			width: 28px;
			height: 28px;
			border-radius: 50%;
			background: var(--bg);
			display: grid;
			place-items: center;
			font-weight: 700;
			font-size: 0.875rem;
		}
		li small {
			display: block;
			color: var(--ink-2);
			font-size: 0.875rem;
			margin-top: 2px;
		}
		.free {
			display: flex;
			gap: 6px;
			align-items: center;
			margin-top: 20px;
			padding-top: 16px;
			border-top: 1px solid var(--line);
			font-size: 0.875rem;
			font-weight: 600;
			color: var(--ok);
		}
	}
</style>

<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { t } from '#lib/t.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
</script>

<svelte:head><title>{t('guide.h1')} · Hamkhooneh</title></svelte:head>

<div class="wrap stack page">
	<h1>{t('guide.h1')}</h1>
	<p class="lead">{t('guide.lead')}</p>

	<section class="section stack">
		<h2>{t('guide.address_h')}</h2>
		<p>{t('guide.address_1')}</p>
		<p>{t('guide.address_2')}</p>
		<p class="notice"><Icon name="info-circle" />{t('guide.address_3')}</p>
	</section>

	<section class="section stack" id="closed">
		<h2>{t('guide.closed_h')}</h2>
		<form method="GET" action="#closed" class="row check">
			<label class="sr" for="d">{t('guide.closed_check')}</label>
			<select id="d" name="d" value={data.checked?.d ?? ''}>
				<option value="" disabled>{t('guide.closed_pick')}</option>
				{#each data.districts as d (d)}<option value={d}>{d}</option>{/each}
			</select>
			<button class="btn">{t('guide.closed_check')}</button>
		</form>
		{#if data.checked}
			<p class="notice" class:ok={!data.checked.closed} role="status">
				<Icon name={data.checked.closed ? 'alert-triangle' : 'check'} />
				{data.checked.closed ? t('guide.closed_yes', { d: data.checked.d }) : t('guide.closed_no', { d: data.checked.d })}
			</p>
		{/if}
	</section>

	<section class="section stack">
		<h2>{t('guide.deadlines_h')}</h2>
		<p>{t('guide.deadlines_1')}</p>
		<p>{t('guide.deadlines_2')}</p>
	</section>

	<section class="section stack">
		<h2>{t('guide.official_h')}</h2>
		<ul class="plain">
			<li><a href="https://e-ikamet.goc.gov.tr" rel="noopener" target="_blank">e-İkamet (goc.gov.tr)</a></li>
			<li><a href="https://www.goc.gov.tr" rel="noopener" target="_blank">Göç İdaresi Başkanlığı</a></li>
			<li><a href="https://iso.metu.edu.tr/en/residence-permit" rel="noopener" target="_blank">METU International: residence permit</a></li>
		</ul>
	</section>

	<section class="section stack">
		<h2>{t('guide.outcomes_h')}</h2>
		<p class="muted">{t('guide.outcomes_none')}</p>
	</section>

	<a class="btn primary block" href="/?ikamet=1">{t('guide.see_rooms')}</a>
</div>

<style>
	.page {
		padding-top: 14px;
		--gap: 14px;
	}
	.lead {
		color: var(--ink-2);
	}
	.check {
		flex-wrap: nowrap;
	}
	.check select {
		flex: 1;
		min-width: 0;
	}
	.check .btn {
		flex: none;
	}
	.plain {
		margin: 0;
		padding-left: 18px;
		display: grid;
		gap: 10px;
	}
	.plain a {
		min-height: 44px;
		display: inline-flex;
		align-items: center;
	}
</style>

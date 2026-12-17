<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { t } from '#lib/t.ts';
</script>

<svelte:head><title>{t('safety.h1')} · BARINEST</title></svelte:head>

<div class="wrap stack page">
	<h1>{t('safety.h1')}</h1>

	<section class="card stack">
		<h2>{t('safety.rules_h')}</h2>
		<ol class="rules">
			<li>{t('safety.rule_1')}</li>
			<li><strong>{t('safety.rule_2')}</strong></li>
			<li>{t('safety.rule_3')}</li>
			<li>{t('safety.rule_4')}</li>
		</ol>
	</section>

	<section class="card stack">
		<h2>{t('safety.badges_h')}</h2>
		<dl class="badges">
			<dt><span class="stamp"><Icon name="user" size={16} />{t('badge.google')}</span></dt>
			<dd>{t('badge.google_how')}</dd>
			<dt><span class="stamp"><Icon name="phone-check" size={16} />{t('badge.phone')}</span></dt>
			<dd>{t('badge.phone_how')}</dd>
			<dt><span class="stamp"><Icon name="school" size={16} />{t('badge.student')}</span></dt>
			<dd>{t('safety.badge_student')}</dd>
			<dt><span class="stamp"><Icon name="video" size={16} />{t('badge.video')}</span></dt>
			<dd>{t('safety.badge_video')}</dd>
		</dl>
	</section>

	<section class="card stack">
		<h2>{t('safety.report_h')}</h2>
		<p>{t('safety.report_body')}</p>
	</section>

	<section class="card stack emergency">
		<h2><Icon name="alert-triangle" />{t('safety.emergency_h')}</h2>
		<a class="btn primary block" href="tel:112">{t('safety.emergency_112')}</a>
		<a class="btn secondary block" href="tel:183">{t('safety.emergency_183')}</a>
	</section>
</div>

<style>
	.page {
		padding-top: 14px;
		--gap: 14px;
	}
	.rules {
		margin: 0;
		padding-left: 20px;
		display: grid;
		gap: 10px;
	}
	.badges {
		margin: 0;
		display: grid;
		gap: 6px;
	}
	.badges dd {
		margin: 0 0 10px;
		color: var(--ink-2);
		font-size: 0.95rem;
	}
	.emergency h2 {
		display: flex;
		gap: 8px;
		align-items: center;
	}
</style>

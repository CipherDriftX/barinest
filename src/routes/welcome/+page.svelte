<script lang="ts">
	import { t } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	// After a first "Continue with Google": the one thing Google doesn't tell us and the rules need.
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{t('welcome.h1', { name: data.name })} · BARINEST</title></svelte:head>

<div class="wrap page">
	<form method="POST" class="stack">
		<h1>{t('welcome.h1', { name: data.name })}</h1>
		<p class="lead">{t('welcome.lead')}</p>
		<fieldset class="field">
			<legend>{t('login.gender')}</legend>
			<div class="seg">
				{#each ['f', 'm', 'x'] as g (g)}
					<label class="choice"><input type="radio" name="gender" value={g} required aria-describedby="gender-why" />{t(`login.gender_${g}` as Key)}</label>
				{/each}
			</div>
			<span class="hint" id="gender-why">{t('login.gender_why')}</span>
			{#if form?.error}<span class="err" role="alert">{t('login.err_gender')}</span>{/if}
		</fieldset>
		<button class="btn primary block">{t('login.verify')}</button>
	</form>
</div>

<style>
	.page {
		padding-top: 18px;
		max-width: 472px;
	}
	.stack {
		--gap: 18px;
	}
	.lead {
		color: var(--ink-2);
	}
	.seg {
		grid-template-columns: repeat(3, 1fr);
	}
	@media (min-width: 900px) {
		.page {
			padding-top: 56px;
		}
	}
</style>

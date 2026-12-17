<script lang="ts">
	// The claim link for a room the team posted, with ready messages for its owner (claims.ts).
	import CopyButton from './CopyButton.svelte';
	import Icon from './Icon.svelte';
	import { t } from '#lib/t.ts';
	import { translator } from '#lib/i18n/index.ts';
	let { url }: { url: string } = $props();
	const en = $derived(translator('en')('claim.msg', { url }));
	const tr = $derived(translator('tr')('claim.msg', { url }));
</script>

<div class="stack claim-link" data-testid="claim-link">
	<p class="link"><Icon name="share" size={16} /><code>{url}</code></p>
	<a class="btn primary block" href="https://wa.me/?text={encodeURIComponent(en)}" target="_blank" rel="noopener"><Icon name="whatsapp" size={20} />{t('claim.send_whatsapp')}</a>
	<div class="row">
		<CopyButton text={url} label={t('claim.copy_link')} />
		<CopyButton text={en} label={t('claim.copy_en')} />
		<CopyButton text={tr} label={t('claim.copy_tr')} />
	</div>
</div>

<style>
	.link {
		display: flex;
		gap: 8px;
		align-items: center;
		overflow-wrap: anywhere;
	}
	.link code {
		font-size: 0.875rem;
	}
	.row {
		flex-wrap: wrap;
	}
</style>

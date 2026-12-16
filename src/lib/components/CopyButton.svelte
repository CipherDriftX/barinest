<script lang="ts">
	import Icon from './Icon.svelte';
	import { t } from '#lib/t.ts';
	let { text, label, cls = 'btn secondary' }: { text: string; label?: string; cls?: string } = $props();
	let done = $state(false);
	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			const ta = document.createElement('textarea');
			ta.value = text;
			document.body.append(ta);
			ta.select();
			document.execCommand('copy');
			ta.remove();
		}
		done = true;
		setTimeout(() => (done = false), 1800);
	}
</script>

<button type="button" class={cls} onclick={copy} aria-live="polite">
	<Icon name={done ? 'check' : 'copy'} size={18} />{done ? t('common.copied') : (label ?? t('common.copy'))}
</button>

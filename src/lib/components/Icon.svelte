<script lang="ts">
	import { STROKE, WHATSAPP_PATH } from '#lib/icons.ts';
	let { name, size = 20, label }: { name: string; size?: number; label?: string } = $props();
</script>

{#if name === 'whatsapp'}
	<svg class="wa-mark" width={size} height={size} viewBox="0 0 24 24" fill="#25D366" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}><path d={WHATSAPP_PATH} /></svg>
{:else}
	<svg
		width={size}
		height={size}
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.8"
		stroke-linecap="round"
		stroke-linejoin="round"
		role={label ? 'img' : undefined}
		aria-label={label}
		aria-hidden={label ? undefined : 'true'}
	>
		{@html STROKE[name] ?? ''}
	</svg>
{/if}

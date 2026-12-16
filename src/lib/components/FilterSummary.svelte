<script lang="ts">
	import { t, money, date } from '#lib/t.ts';
	type F = { kind?: string; budget?: number; university?: string; district?: string; move_by?: string; ikamet_ready?: boolean; women_only?: boolean };
	let { f }: { f: F } = $props();
	const parts = $derived(
		[
			f.kind === 'team' ? t('find.kind_team') : t('find.kind_room'),
			f.university ?? f.district ?? t('find.near_any'),
			f.budget ? `≤ ${money(f.budget)} TL` : null,
			f.move_by ? `${t('find.move_by')} ${date(f.move_by)}` : null,
			f.ikamet_ready ? t('find.ikamet_ready') : null,
			f.women_only ? t('find.women_only') : null
		].filter(Boolean)
	);
</script>

<span class="sum">{parts.join(' · ')}</span>

<style>
	.sum {
		font-weight: 600;
	}
</style>

<script lang="ts">
	import Icon from './Icon.svelte';
	import { t, date } from '#lib/t.ts';
	let { phone = true, student = null, studentCheck = null, video = null }: { phone?: boolean; student?: string | null; studentCheck?: string | null; video?: string | null } = $props();
</script>

<ul class="badges">
	{#if phone}
		<li>
			<span class="stamp"><Icon name="phone-check" size={16} />{t('badge.phone')}</span>
			<p>{t('badge.phone_how')}</p>
		</li>
	{/if}
	{#if student}
		<li>
			<span class="stamp"><Icon name="school" size={16} />{t('badge.student')}</span>
			<p>{t('badge.student_how', { check: studentCheck ?? '', date: date(student) })}</p>
		</li>
	{/if}
	{#if video}
		<li>
			<span class="stamp"><Icon name="video" size={16} />{t('badge.video')}</span>
			<p>{t('badge.video_how', { date: date(video) })}</p>
		</li>
	{/if}
	{#if !student && !video}
		<li>
			<span class="stamp plain"><Icon name="info-circle" size={16} />{t('badge.none')}</span>
			<p>{t('badge.none_how')}</p>
		</li>
	{/if}
</ul>

<style>
	.badges {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 14px;
	}
	li {
		display: grid;
		gap: 6px;
		justify-items: start;
	}
	p {
		font-size: 0.9rem;
		color: var(--ink-2);
	}
</style>

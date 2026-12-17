<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { t, money } from '#lib/t.ts';
	import type { PageProps } from './$types';
	import { shrinkInput, fileBytes, UPLOAD_MAX } from '#lib/shrink.ts';

	// Me (docs/redesign.md 7.9): who you are to hosts, your rooms, and the account. A list, not a form.
	let { data, form }: PageProps = $props();
	const u = $derived(data.user);
	let shrinking = $state(0);
	let tooBig = $state('');
	async function pick(e: Event, max: number, submit: boolean) {
		const input = e.currentTarget as HTMLInputElement;
		shrinking++;
		tooBig = '';
		await shrinkInput(input, max, 1);
		shrinking--;
		if (submit) input.form?.requestSubmit();
	}
	function guard(e: SubmitEvent, which: string) {
		if (shrinking || fileBytes(e.currentTarget as HTMLFormElement) > UPLOAD_MAX) {
			e.preventDefault();
			if (!shrinking) tooBig = which;
		}
	}
</script>

<svelte:head><title>{t('me.h1')} · BARINEST</title></svelte:head>

<div class="wrap page">
	<h1>{t('me.h1')}</h1>

	<form method="POST" action="?/profile" enctype="multipart/form-data" class="who" onsubmit={(e) => guard(e, 'photo')}>
		<label class="pic" aria-label={t('me.photo_change')}>
			{#if u.photo}<img class="avatar big" src="/media/{u.photo}-s.webp" alt="" width="64" height="64" />{:else}<span class="avatar big">{u.first_name.slice(0, 1).toUpperCase()}</span>{/if}
			<span class="cam"><Icon name="camera" size={14} /></span>
			<input name="photo" type="file" accept="image/*" onchange={(e) => pick(e, 1280, true)} />
		</label>
		<input type="hidden" name="university" value={u.university ?? ''} />
		<div>
			<p class="name">{u.first_name}</p>
			{#if u.phone_verified}<p class="check"><Icon name="check" size={16} />{t('badge.phone')}</p>{/if}
			{#if u.google}<p class="check"><Icon name="check" size={16} />{t('badge.google')}</p>{/if}
			{#if u.student_verified_at}<p class="check"><Icon name="check" size={16} />{t('badge.student')}</p>{/if}
		</div>
	</form>
	{#if form?.error === 'photo'}<p class="err">{t('post.err_photo_file')}</p>{/if}
	{#if tooBig === 'photo'}<p class="err" role="alert">{t('upload.too_big')}</p>{/if}
	{#if form?.saved}<p class="check plain" role="status">{t('me.saved')}</p>{/if}

	<ul class="rows">
		<li>
			<details>
				<summary class="rowlink"><Icon name="school" size={22} /><span class="grow">{t('me.university')}</span><span class="end">{u.university ?? t('me.not_set')}<Icon name="chevron-down" size={18} /></span></summary>
				<form method="POST" action="?/profile" class="inline">
					<select name="university" aria-label={t('me.university')} value={u.university ?? ''}>
						<option value="">{t('post.university_none')}</option>
						{#each data.universities as x (x)}<option value={x}>{x}</option>{/each}
					</select>
					<button class="btn">{t('common.save')}</button>
				</form>
			</details>
		</li>
		<li>
			{#if u.student_verified_at}
				<p class="rowlink"><Icon name="id" size={22} /><span class="grow">{t('me.student')}</span><span class="end check">{t('me.student_done')}</span></p>
			{:else if data.docPending || form?.docSent}
				<p class="rowlink"><Icon name="id" size={22} /><span class="grow">{t('me.student')}</span><span class="end">{t('me.student_pending')}</span></p>
			{:else}
				<details id="verify">
					<summary class="rowlink"><Icon name="id" size={22} /><span class="grow">{t('me.student')}</span><span class="end">{t('me.student_get')}<Icon name="chevron-down" size={18} /></span></summary>
					<form method="POST" action="?/verify" enctype="multipart/form-data" class="doc" onsubmit={(e) => guard(e, 'doc')}>
						<p class="hint">{t('me.verify_student_how')}</p>
						<!-- 1600 px keeps a student card readable for the operator -->
						<input type="file" name="doc" accept="image/*" required aria-label={t('me.verify_upload')} onchange={(e) => pick(e, 1600, false)} />
						<button class="btn" disabled={shrinking > 0}>{t('me.verify_upload')}</button>
						{#if form?.error === 'doc'}<p class="err">{t('post.err_photo_file')}</p>{/if}
						{#if tooBig === 'doc'}<p class="err" role="alert">{t('upload.too_big')}</p>{/if}
					</form>
				</details>
			{/if}
		</li>
	</ul>

	{#if data.listings.length}
		<h2 class="h2">{t('me.listings')}</h2>
		<ul class="rows">
			{#each data.listings as l (l.id)}
				<li>
					<a class="rowlink" href="/p/{l.id}">
						<Icon name="home" size={22} />
						<span class="grow">{t('listing.room_in', { district: l.district })}<span class="muted small line">{money(l.rent_share)} TL</span></span>
						<span class="end">{#if l.status === 'filled'}<span class="chip no">{t('me.filled')}</span>{/if}<Icon name="chevron-right" size={18} /></span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}

	<ul class="rows more">
		{#if data.alerts}<li><a class="rowlink" href="/alerts"><Icon name="bell" size={22} /><span class="grow">{t('me.alerts')}</span><Icon name="chevron-right" size={18} /></a></li>{/if}
		<li><a class="rowlink" href="/ikamet"><Icon name="file-certificate" size={22} /><span class="grow">{t('me.guide_ikamet')}</span><Icon name="chevron-right" size={18} /></a></li>
		<li><a class="rowlink" href="/safety"><Icon name="shield-check" size={22} /><span class="grow">{t('me.guide_safety')}</span><Icon name="chevron-right" size={18} /></a></li>
		<li><a class="rowlink" href="/me/data" download><Icon name="download" size={22} /><span class="grow">{t('me.data')}</span></a></li>
		<li><form method="POST" action="/logout"><button class="rowlink"><Icon name="logout" size={22} /><span class="grow">{t('common.signout')}</span></button></form></li>
		<li>
			<details>
				<summary class="rowlink bad"><Icon name="trash" size={22} /><span class="grow">{t('me.delete')}</span></summary>
				<form method="POST" action="?/delete" class="doc">
					<label for="confirm" class="hint">{t('me.delete_confirm')}</label>
					<input id="confirm" name="confirm" type="text" autocomplete="off" />
					<button class="btn">{t('me.delete')}</button>
					{#if form?.error === 'confirm'}<p class="err">{t('me.delete_type')}</p>{/if}
				</form>
			</details>
		</li>
	</ul>
</div>

<style>
	h1 {
		margin: 8px 0 20px;
	}
	.who {
		display: flex;
		align-items: center;
		gap: 16px;
		margin-bottom: 16px;
	}
	.pic {
		position: relative;
		cursor: pointer;
	}
	.pic input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
	.pic:has(input:focus-visible) {
		outline: 3px solid var(--focus);
		outline-offset: 2px;
		border-radius: 50%;
	}
	.big {
		width: 64px;
		height: 64px;
		font-size: 1.5rem;
	}
	.cam {
		position: absolute;
		right: -2px;
		bottom: -2px;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--bg);
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.3);
		display: grid;
		place-items: center;
	}
	.name {
		font-size: 1.25rem;
		font-weight: 700;
	}
	.rows {
		border-top: 1px solid var(--line);
		border-bottom: 1px solid var(--line);
	}
	.more {
		margin-top: 28px;
	}
	.h2 {
		font-size: 1.0625rem;
		margin: 28px 0 8px;
	}
	details summary {
		list-style: none;
	}
	details summary::-webkit-details-marker {
		display: none;
	}
	details[open] summary .end :global(svg) {
		rotate: 180deg;
	}
	.inline {
		display: flex;
		gap: 8px;
		padding-bottom: 12px;
	}
	.inline select {
		flex: 1;
	}
	.doc {
		display: grid;
		gap: 10px;
		padding-bottom: 16px;
	}
	.grow {
		display: grid;
	}
	.line {
		font-weight: 400;
	}
	.more form {
		margin: 0;
	}
</style>

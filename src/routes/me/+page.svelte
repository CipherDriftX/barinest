<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { t, date, money } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';
	import { shrinkInput, fileBytes, UPLOAD_MAX } from '#lib/shrink.ts';
	let { data, form }: PageProps = $props();
	const u = $derived(data.user);
	const p = $derived(data.profile);
	const pr = (i: number) => u.prompts[i] ?? { prompt: '', answer: '' };
	const fv = (k: string) => (p?.facts as Record<string, string> | undefined)?.[k] ?? '';

	// Shrink on the phone before upload, so the form fits the host's 4.5 MB cap (see #lib/shrink.ts).
	let shrinking = $state(0);
	let tooBig = $state('');
	async function shrink(e: Event, max: number) {
		shrinking++;
		tooBig = '';
		await shrinkInput(e.currentTarget as HTMLInputElement, max, 1);
		shrinking--;
	}
	function guard(e: SubmitEvent, which: string) {
		if (shrinking || fileBytes(e.currentTarget as HTMLFormElement) > UPLOAD_MAX) {
			e.preventDefault();
			if (!shrinking) tooBig = which;
		}
	}
</script>

<div class="wrap stack page">
	<h1>{t('me.h1')}</h1>

	<section class="card preview" aria-labelledby="prev-h">
		<h2 id="prev-h" class="muted small-h">{t('me.preview')}</h2>
		<div class="who">
			{#if u.photo}<img src="/media/{u.photo}-s.webp" alt="" width="56" height="56" />{:else}<span class="av" aria-hidden="true">{u.first_name.slice(0, 1).toUpperCase()}</span>{/if}
			<div>
				<strong>{u.first_name}</strong>{#if u.university}<span class="muted">, {u.university}</span>{/if}
				<div class="row">
					<span class="stamp"><Icon name="phone-check" size={14} />{t('badge.phone')}</span>
					{#if u.student_verified_at}<span class="stamp"><Icon name="school" size={14} />{t('badge.student')}</span>{/if}
				</div>
			</div>
		</div>
		{#each u.prompts as q (q.prompt)}<p><span class="muted">{t(`prompt.${q.prompt}` as Key)}</span> {q.answer}</p>{/each}
	</section>

	<section class="card stack" id="verify" aria-labelledby="ver-h">
		<h2 id="ver-h">{t('me.verify_h')}</h2>
		<p>{t('me.verify_phone', { date: date(u.phone_verified_at) })}</p>
		{#if u.student_verified_at}
			<p>{t('me.verify_student', { check: u.student_check ?? '', date: date(u.student_verified_at) })}</p>
		{:else if data.docPending || form?.docSent}
			<p class="chip warn">{t('me.verify_pending')}</p>
		{:else}
			<p>{t('me.verify_student_none')}</p>
			<p class="hint">{t('me.verify_student_how')}</p>
			<form method="POST" action="?/verify" enctype="multipart/form-data" class="row" onsubmit={(e) => guard(e, 'doc')}>
				<!-- 1600 px keeps a student card readable for the operator -->
				<input type="file" name="doc" accept="image/*" required aria-label={t('me.verify_upload')} onchange={(e) => shrink(e, 1600)} />
				<button class="btn secondary" disabled={shrinking > 0}>{t('me.verify_upload')}</button>
			</form>
			{#if form?.error === 'doc'}<p class="err">{t('post.err_photo_file')}</p>{/if}
			{#if tooBig === 'doc'}<p class="err" role="alert">{t('upload.too_big')}</p>{/if}
		{/if}
	</section>

	<form method="POST" action="?/profile" enctype="multipart/form-data" class="card stack" aria-labelledby="prof-h" onsubmit={(e) => guard(e, 'photo')}>
		<h2 id="prof-h">{t('me.profile')}</h2>
		<div class="field">
			<label for="university">{t('me.university')}</label>
			<select id="university" name="university" value={u.university ?? ''}>
				<option value="">{t('post.university_none')}</option>
				{#each data.universities as x (x)}<option value={x}>{x}</option>{/each}
			</select>
		</div>
		<div class="field">
			<label for="photo">{t('listing.photos')} <span class="muted">({t('common.optional')})</span></label>
			<input id="photo" name="photo" type="file" accept="image/*" onchange={(e) => shrink(e, 1280)} />
			{#if form?.error === 'photo'}<span class="err">{t('post.err_photo_file')}</span>{/if}
			{#if tooBig === 'photo'}<span class="err" role="alert">{t('upload.too_big')}</span>{/if}
		</div>
		<fieldset class="field">
			<legend>{t('me.prompts')}</legend>
			{#each [0, 1] as i (i)}
				<div class="pq">
					<select name="prompt_{i}" value={pr(i).prompt} aria-label={t('post.person_prompt')}>
						<option value="">{t('fact.unset')}</option>
						{#each data.prompts as q (q)}<option value={q}>{t(`prompt.${q}` as Key)}</option>{/each}
					</select>
					<input name="answer_{i}" type="text" maxlength="140" defaultValue={pr(i).answer} aria-label={t('post.person_answer')} />
				</div>
			{/each}
		</fieldset>

		<h2>{t('me.search_h')}</h2>
		<p class="hint">{t('me.search_hint')}</p>
		<div class="two">
			<div class="field">
				<label for="budget_max">{t('me.budget')}</label>
				<input id="budget_max" name="budget_max" type="number" inputmode="numeric" min="0" step="500" defaultValue={p?.budget_max ?? ''} />
			</div>
			<div class="field">
				<label for="move_in">{t('me.move_in')}</label>
				<input id="move_in" name="move_in" type="date" defaultValue={p?.move_in ?? ''} />
			</div>
		</div>
		<fieldset class="field">
			<legend>{t('me.ikamet_need')}</legend>
			<div class="seg">
				{#each ['yes', 'no', 'unsure'] as n (n)}<label class="choice"><input type="radio" name="ikamet_need" defaultValue={n} checked={p?.ikamet_need === n} />{t(`me.ikamet_${n}` as Key)}</label>{/each}
			</div>
		</fieldset>
		<label class="choice"><input type="checkbox" name="women_only_pref" value="1" checked={p?.women_only_pref === 1} />{t('me.women_pref')}</label>
		{#each Object.entries(data.facts) as [fk, opts] (fk)}
			<div class="field">
				<label for="f_{fk}">{t(`fact.${fk}` as Key)}</label>
				<select id="f_{fk}" name="fact_{fk}" value={fv(fk)}>
					<option value="">{t('fact.unset')}</option>
					{#each opts as o (o)}<option value={o}>{t(`fact.${fk}.${o}` as Key)}</option>{/each}
				</select>
			</div>
		{/each}
		{#if form?.saved}<p class="notice ok" role="status"><Icon name="check" />{t('me.saved')}</p>{/if}
		<button class="btn primary block" disabled={shrinking > 0}>{t('common.save')}</button>
	</form>

	<section class="card stack">
		<h2>{t('me.listings')}</h2>
		{#if data.listings.length === 0}
			<p class="muted">{t('me.no_listings')}</p>
			<a class="btn secondary block" href="/post">{t('nav.post')}</a>
		{:else}
			<ul class="plain">
				{#each data.listings as l (l.id)}
					<li><a href="/p/{l.id}">{l.kind === 'room' ? t('listing.room_in', { district: l.district }) : t('kind.team')} · {money(l.rent_share)} TL</a>{#if l.status === 'filled'}<span class="chip ok">{t('requests.status.filled')}</span>{/if}</li>
				{/each}
			</ul>
		{/if}
	</section>

	<nav class="card links" aria-label={t('me.h1')}>
		<a href="/alerts"><Icon name="bell" />{t('me.alerts')}</a>
		<a href="/found"><Icon name="home" />{t('me.found')}</a>
		<a href="/ikamet"><Icon name="file-certificate" />{t('guide.h1')}</a>
		<a href="/safety"><Icon name="shield-check" />{t('safety.h1')}</a>
		<a href="/me/data" download><Icon name="download" />{t('me.data')}</a>
		<form method="POST" action="/logout"><button class="link"><Icon name="logout" />{t('common.signout')}</button></form>
	</nav>

	<details class="card danger">
		<summary class="link">{t('me.delete')}</summary>
		<form method="POST" action="?/delete" class="stack">
			<label for="confirm">{t('me.delete_confirm')}</label>
			<input id="confirm" name="confirm" type="text" autocomplete="off" required aria-invalid={form?.error === 'confirm'} />
			<button class="btn secondary block"><Icon name="trash" />{t('me.delete')}</button>
		</form>
	</details>
</div>

<style>
	.page {
		padding-top: 14px;
		--gap: 14px;
	}
	.small-h {
		font-size: 0.9rem;
		font-family: var(--body);
		margin-bottom: 10px;
	}
	.preview {
		display: grid;
		gap: 10px;
	}
	.who {
		display: flex;
		gap: 12px;
		align-items: center;
	}
	.who img,
	.av {
		width: 56px;
		height: 56px;
		border-radius: 50%;
		object-fit: cover;
		flex: none;
	}
	.av {
		display: grid;
		place-items: center;
		background: var(--paper-2);
		font: 800 1.3rem/1 var(--display);
	}
	.two {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}
	.pq {
		display: grid;
		gap: 6px;
		margin-bottom: 8px;
	}
	.plain {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.plain li {
		display: flex;
		gap: 8px;
		align-items: center;
		min-height: 44px;
	}
	.links {
		display: grid;
		gap: 0;
		padding: 6px 18px;
	}
	.links a,
	.links .link {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 48px;
		text-decoration: none;
		color: var(--ink);
		font-weight: 600;
	}
	.danger summary {
		color: var(--bad);
	}
</style>

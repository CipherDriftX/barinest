<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from './Icon.svelte';
	import { t } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';

	type Props = {
		kind: 'room' | 'team';
		districts: { name: string; closed: boolean }[];
		universities: string[];
		values?: Record<string, string>;
		errors?: Record<string, string>;
		closedWarn?: boolean;
		editing?: boolean;
		photoCount?: number;
	};
	let { kind, districts, universities, values = {}, errors = {}, closedWarn = false, editing = false, photoCount = 0 }: Props = $props();

	let k = $state<'room' | 'team'>(values.kind === 'team' || values.kind === 'room' ? (values.kind as 'room' | 'team') : kind);
	let district = $state(values.district ?? '');
	let bills = $state(values.bills_mode ?? 'extra');
	let women = $state(values.women_only === '1');
	let busy = $state(false);
	let resizing = $state(false);
	const closed = $derived(districts.find((d) => d.name === district)?.closed ?? false);
	const today = new Date().toISOString().slice(0, 10);
	const v = (name: string, fallback = '') => values[name] ?? fallback;
	const err = (name: string) => (errors[name] ? (errors[name].startsWith('post.') ? t(errors[name] as Key) : t(`post.err.${errors[name]}` as Key)) : '');
	const facts = {
		smoking: ['no', 'outside', 'yes'],
		quiet: ['22', '23', '00', 'late'],
		clean: ['relaxed', 'tidy', 'very'],
		guests: ['rarely', 'sometimes', 'often'],
		food: ['own', 'share']
	} as const;
	const prompts = ['strict_about', 'weeknight', 'kitchen', 'weekend', 'need_from_you'];

	// Phone photos are 3 to 6 MB. Shrink them on the phone before upload, so 3 photos cost
	// about 1 MB on slow 4G instead of 15 MB (D2). The server resizes again either way.
	async function shrink(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		if (!input.files?.length || typeof DataTransfer === 'undefined') return;
		resizing = true;
		const dt = new DataTransfer();
		for (const file of Array.from(input.files).slice(0, 8)) {
			try {
				const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
				const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
				const c = document.createElement('canvas');
				c.width = Math.round(bmp.width * scale);
				c.height = Math.round(bmp.height * scale);
				c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
				const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/jpeg', 0.82));
				dt.items.add(new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }));
			} catch {
				dt.items.add(file);
			}
		}
		input.files = dt.files;
		resizing = false;
	}
</script>

<form
	method="POST"
	enctype="multipart/form-data"
	class="post stack"
	use:enhance={() => {
		busy = true;
		return async ({ update }) => {
			await update({ reset: false });
			busy = false;
		};
	}}
>
	{#if Object.keys(errors).length}<div class="notice bad" role="alert"><Icon name="alert-triangle" />{t('post.err_fields')}</div>{/if}

	{#if !editing}
		<fieldset class="field">
			<legend>{t('post.kind')}</legend>
			<div class="seg">
				<label class="choice"><input type="radio" name="kind" value="room" bind:group={k} />{t('post.kind_room')}</label>
				<label class="choice"><input type="radio" name="kind" value="team" bind:group={k} />{t('post.kind_team')}</label>
			</div>
		</fieldset>
	{:else}
		<input type="hidden" name="kind" defaultValue={k} />
	{/if}

	{#if k === 'room'}
		<section class="block">
			<h2>{t('post.photos')}</h2>
			<label class="drop" class:bad={errors.photos}>
				<Icon name="camera" size={26} />
				<span>{t('post.photos_hint')}</span>
				<input name="photos" type="file" accept="image/*" multiple onchange={shrink} aria-invalid={Boolean(errors.photos)} />
			</label>
			{#if editing && photoCount}<p class="hint row"><Icon name="check" size={16} />{photoCount}</p>{/if}
			{#if resizing}<p class="hint" aria-live="polite">…</p>{/if}
			{#if errors.photos}<span class="err" role="alert">{err('photos')}</span>{/if}
		</section>
	{:else}
		<section class="block notice info">
			<div class="stack">
				<strong>{t('listing.how_team')}</strong>
				<p>{t('listing.how_team_1')}</p>
				<p>{t('listing.how_team_2')}</p>
			</div>
		</section>
	{/if}

	<section class="block stack">
		<h2>{t('post.money')}</h2>
		<div class="field">
			<label for="rent_share">{k === 'room' ? t('post.rent_share') : t('post.budget_each')}</label>
			<input id="rent_share" name="rent_share" type="number" inputmode="numeric" min="1000" step="100" required defaultValue={v('rent_share')} aria-invalid={Boolean(errors.rent_share)} />
			{#if errors.rent_share}<span class="err">{err('rent_share')}</span>{/if}
		</div>
		{#if k === 'room'}
			<fieldset class="field">
				<legend>{t('post.bills')}</legend>
				<div class="seg">
					<label class="choice"><input type="radio" name="bills_mode" value="included" bind:group={bills} />{t('post.bills_included')}</label>
					<label class="choice"><input type="radio" name="bills_mode" value="extra" bind:group={bills} />{t('post.bills_extra')}</label>
				</div>
			</fieldset>
			{#if bills === 'extra'}
				<div class="field">
					<label for="bills_est">{t('post.bills_est')} <span class="muted">({t('common.optional')})</span></label>
					<input id="bills_est" name="bills_est" type="number" inputmode="numeric" min="0" step="50" defaultValue={v('bills_est')} />
					{#if errors.bills_est}<span class="err">{err('bills_est')}</span>{/if}
				</div>
			{/if}
			<div class="field">
				<label for="deposit">{t('post.deposit')} <span class="muted">({t('common.optional')})</span></label>
				<input id="deposit" name="deposit" type="number" inputmode="numeric" min="0" step="100" defaultValue={v('deposit')} />
				{#if errors.deposit}<span class="err">{err('deposit')}</span>{/if}
			</div>
		{/if}
	</section>

	<section class="block stack">
		<h2>{t('post.where')}</h2>
		<div class="field">
			<label for="district">{t('post.district')}</label>
			<select id="district" name="district" required bind:value={district} aria-invalid={Boolean(errors.district)}>
				<option value="" disabled>{t('post.district_pick')}</option>
				{#each districts as d (d.name)}<option value={d.name}>{d.name}</option>{/each}
			</select>
			{#if errors.district}<span class="err">{err('district')}</span>{/if}
		</div>
		{#if (closed || closedWarn) && k === 'room'}
			<div class="notice" role="alert">
				<Icon name="alert-triangle" />
				<div class="stack">
					<p>{t('post.closed_warn')}</p>
					<label class="row"><input type="checkbox" name="closed_ok" value="1" checked={v('closed_ok') === '1'} />{t('post.closed_ok')}</label>
				</div>
			</div>
		{/if}
		<div class="field">
			<label for="neighborhood">{t('post.neighborhood')} <span class="muted">({t('common.optional')})</span></label>
			<input id="neighborhood" name="neighborhood" type="text" maxlength="60" defaultValue={v('neighborhood')} />
		</div>
		{#if k === 'room'}
			<div class="field">
				<label for="exact_address">{t('post.address')} <span class="muted">({t('common.optional')})</span></label>
				<input id="exact_address" name="exact_address" type="text" maxlength="200" autocomplete="street-address" defaultValue={v('exact_address')} aria-describedby="addr-hint" />
				<span class="hint" id="addr-hint"><Icon name="lock" size={14} /> {t('post.address_hint')}</span>
			</div>
		{/if}
		<div class="two">
			<div class="field">
				<label for="university">{t('post.university')}</label>
				<select id="university" name="university" value={v('university')}>
					<option value="">{t('post.university_none')}</option>
					{#each universities as u (u)}<option value={u}>{u}</option>{/each}
				</select>
			</div>
			<div class="field">
				<label for="commute_min">{t('post.commute')}</label>
				<input id="commute_min" name="commute_min" type="number" inputmode="numeric" min="1" max="180" defaultValue={v('commute_min')} aria-describedby="commute-hint" />
			</div>
		</div>
		<span class="hint" id="commute-hint">{t('post.commute_hint')}</span>
	</section>

	<section class="block stack">
		<h2>{t('post.when')}</h2>
		<div class="two">
			<div class="field">
				<label for="move_in">{t('post.move_in')}</label>
				<input id="move_in" name="move_in" type="date" min={today} required defaultValue={v('move_in')} aria-invalid={Boolean(errors.move_in)} />
				{#if errors.move_in}<span class="err">{err('move_in')}</span>{/if}
			</div>
			<div class="field">
				<label for="min_stay_months">{t('post.min_stay')}</label>
				<input id="min_stay_months" name="min_stay_months" type="number" inputmode="numeric" min="1" max="36" defaultValue={v('min_stay_months')} />
			</div>
		</div>
		{#if k === 'team'}
			<div class="field">
				<label for="team_size">{t('post.team_size')}</label>
				<select id="team_size" name="team_size" value={v('team_size', '3')}>
					{#each [2, 3, 4] as n (n)}<option value={String(n)}>{n}</option>{/each}
				</select>
				{#if errors.team_size}<span class="err">{err('team_size')}</span>{/if}
			</div>
		{/if}
	</section>

	{#if k === 'room'}
		<fieldset class="block field ikamet" aria-describedby="ik-why">
			<legend><Icon name="file-certificate" size={20} />{t('post.ikamet')}</legend>
			<span class="hint" id="ik-why">{t('post.ikamet_why')}</span>
			<div class="choices">
				{#each ['lease', 'taahhut', 'no'] as a (a)}
					<label class="choice">
						<input type="radio" name="ikamet" defaultValue={a} required checked={v('ikamet') === a} />
						<span>{t(`ikamet.${a}` as Key)}<small>{t(`ikamet.${a}_help` as Key)}</small></span>
					</label>
				{/each}
			</div>
			{#if errors.ikamet}<span class="err" role="alert">{err('ikamet')}</span>{/if}
		</fieldset>
	{/if}

	<fieldset class="block field">
		<legend>{t('post.who_can')}</legend>
		<div class="choices">
			<label class="choice"><input type="checkbox" name="women_only" value="1" bind:checked={women} />{t('post.women_only')}</label>
			{#if women}
				<label class="choice"><input type="checkbox" name="verified_women_only" value="1" checked={v('verified_women_only') === '1'} />{t('post.verified_women_only')}</label>
			{/if}
		</div>
	</fieldset>

	<section class="block stack">
		<h2>{k === 'room' ? t('post.people') : t('post.people_team')}</h2>
		{#each [0, 1, 2] as i (i)}
			{#if i === 0 || v(`person_${i}_name`)}
				{@render person(i)}
			{:else}
				<details>
					<summary class="link"><Icon name="plus" size={18} />{t('post.add_person')}</summary>
					{@render person(i)}
				</details>
			{/if}
		{/each}
	</section>

	<section class="block stack">
		<h2>{t('post.house')}</h2>
		{#each Object.entries(facts) as [fk, opts] (fk)}
			<div class="field">
				<label for="fact_{fk}">{t(`fact.${fk}` as Key)}</label>
				<select id="fact_{fk}" name="fact_{fk}" value={v(`fact_${fk}`)}>
					<option value="">{t('fact.unset')}</option>
					{#each opts as o (o)}<option value={o}>{t(`fact.${fk}.${o}` as Key)}</option>{/each}
				</select>
			</div>
		{/each}
	</section>

	<section class="block stack">
		<div class="field">
			<label for="note">{t('post.note')} <span class="muted">({t('common.optional')})</span></label>
			<textarea id="note" name="note" maxlength="400" rows="3">{v('note')}</textarea>
			{#if errors.note}<span class="err">{err('note')}</span>{/if}
		</div>
		<label class="choice agent" class:bad={errors.not_agent}>
			<input type="checkbox" name="not_agent" value="1" required checked={editing || v('not_agent') === '1'} />
			<span>{t('post.not_agent')}</span>
		</label>
		{#if errors.not_agent}<span class="err" role="alert">{err('not_agent')}</span>{/if}
	</section>

	<div class="actionbar">
		<button class="btn primary block" disabled={busy || resizing} data-testid="submit-post">{editing ? t('common.save') : k === 'room' ? t('post.submit_room') : t('post.submit_team')}</button>
	</div>
</form>

{#snippet person(i: number)}
	<div class="person">
		<div class="two">
			<div class="field">
				<label for="p{i}n">{t('post.person_name')}</label>
				<input id="p{i}n" name="person_{i}_name" type="text" maxlength="40" defaultValue={v(`person_${i}_name`)} />
			</div>
			<div class="field">
				<label for="p{i}u">{t('post.person_uni')}</label>
				<input id="p{i}u" name="person_{i}_university" type="text" maxlength="80" defaultValue={v(`person_${i}_university`)} list="unis" />
			</div>
		</div>
		<div class="field">
			<label for="p{i}p">{t('post.person_prompt')}</label>
			<select id="p{i}p" name="person_{i}_prompt" value={v(`person_${i}_prompt`)}>
				<option value="">{t('fact.unset')}</option>
				{#each prompts as p (p)}<option value={p}>{t(`prompt.${p}` as Key)}</option>{/each}
			</select>
		</div>
		<div class="field">
			<label for="p{i}a">{t('post.person_answer')}</label>
			<input id="p{i}a" name="person_{i}_answer" type="text" maxlength="140" defaultValue={v(`person_${i}_answer`)} />
		</div>
	</div>
{/snippet}

<datalist id="unis">{#each universities as u (u)}<option value={u}></option>{/each}</datalist>

<style>
	.post {
		--gap: 14px;
	}
	.block {
		padding: 16px;
		background: var(--card);
		border: 1px solid var(--line);
		border-radius: var(--r-l);
	}
	.block.notice {
		background: var(--paper-2);
	}
	.block > h2,
	.block > legend {
		font-size: 1.05rem;
		margin-bottom: 4px;
	}
	.ikamet {
		border: 1.5px solid var(--ok);
	}
	.ikamet legend {
		display: flex;
		gap: 8px;
		align-items: center;
		float: left;
		width: 100%;
		margin-bottom: 4px;
	}
	.ikamet legend + * {
		clear: both;
	}
	.drop {
		position: relative;
		display: grid;
		justify-items: center;
		gap: 8px;
		text-align: center;
		padding: 22px 16px;
		border: 2px dashed var(--line-strong);
		border-radius: var(--r-m);
		color: var(--ink-2);
		cursor: pointer;
	}
	.drop.bad {
		border-color: var(--bad);
	}
	.drop input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
	.two {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}
	.person {
		display: grid;
		gap: 10px;
		padding-top: 6px;
	}
	details[open] summary {
		margin-bottom: 6px;
	}
	.agent.bad {
		border-color: var(--bad);
	}
	.row input[type='checkbox'] {
		width: 20px;
		height: 20px;
		accent-color: var(--act);
	}
	.actionbar {
		margin: 0 calc(-1 * var(--gutter));
	}
	@media (max-width: 360px) {
		.two {
			grid-template-columns: 1fr;
		}
	}
</style>

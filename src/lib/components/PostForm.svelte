<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from './Icon.svelte';
	import { t } from '#lib/t.ts';
	import type { Key } from '#lib/i18n/index.ts';
	import { shrinkInput, fileBytes, UPLOAD_MAX } from '#lib/shrink.ts';

	// Post a room: the 6 things a seeker decides on, on one screen (docs/redesign.md 7.5).
	// Editing adds "More details"; fields the screens no longer show ride along as hidden inputs.
	type Props = {
		districts: { name: string; closed: boolean }[];
		universities: string[];
		values?: Record<string, string>;
		errors?: Record<string, string>;
		closedWarn?: boolean;
		editing?: boolean;
		photoCount?: number;
		draft?: Draft;
		// A room in someone's flat, or a team looking for a whole flat together (no photos, no ikamet).
		kind?: 'room' | 'team';
	};
	export type Draft = { rent: string; bills: string; billsEst: string; district: string; ikamet: string; moveIn: string; women: boolean; photo: string | null; photos: number };
	let { districts, universities, values = {}, errors = {}, closedWarn = false, editing = false, photoCount = 0, draft = $bindable(), kind = 'room' }: Props = $props();
	const team = $derived((values.kind ?? kind) === 'team');

	const v = (name: string, fallback = '') => values[name] ?? fallback;
	let district = $state(v('district'));
	let bills = $state(v('bills_mode', 'extra'));
	let busy = $state(false);
	let resizing = $state(false);
	let tooBig = $state(false);
	let thumbs = $state<string[]>([]);
	const closed = $derived(districts.find((d) => d.name === district)?.closed ?? false);
	const today = new Date().toISOString().slice(0, 10);
	const err = (name: string) => (errors[name] ? (errors[name].startsWith('post.') ? t(errors[name] as Key) : t(`post.err.${errors[name]}` as Key)) : '');
	const hidden = $derived(Object.entries(values).filter(([k]) => /^fact_|^person_\d+_(prompt|answer)$|^verified_women_only$/.test(k)));
	const people = $derived([0, 1, 2].map((i) => ({ name: v(`person_${i}_name`), uni: v(`person_${i}_university`) })));

	// Phone photos are 3 to 6 MB. Shrink them on the phone before upload, so 3 photos cost
	// about 1 MB on slow 4G instead of 15 MB (D2), and every form fits the host's 4.5 MB cap.
	async function shrink(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		resizing = true;
		tooBig = false;
		await shrinkInput(input);
		for (const u of thumbs) URL.revokeObjectURL(u);
		thumbs = Array.from(input.files ?? []).map((f) => URL.createObjectURL(f));
		resizing = false;
		sync(input.form);
	}

	// The live preview on the post page (desktop) reads what is typed so far. The inputs stay
	// uncontrolled (defaultValue) so a slow phone never loses typing to hydration.
	function sync(form: HTMLFormElement | null) {
		if (!form) return;
		const f = new FormData(form);
		const g = (k: string) => String(f.get(k) ?? '');
		draft = { rent: g('rent_share'), bills: g('bills_mode'), billsEst: g('bills_est'), district: g('district'), ikamet: g('ikamet'), moveIn: g('move_in'), women: g('women_only') === '1', photo: thumbs[0] ?? null, photos: thumbs.length };
	}
</script>

<form
	method="POST"
	enctype="multipart/form-data"
	class="post with-bar"
	oninput={(e) => sync(e.currentTarget)}
	onchange={(e) => sync(e.currentTarget)}
	use:enhance={({ formElement, cancel }) => {
		if (fileBytes(formElement) > UPLOAD_MAX) {
			tooBig = true;
			cancel();
			return;
		}
		busy = true;
		return async ({ update }) => {
			await update({ reset: false });
			busy = false;
		};
	}}
>
	<input type="hidden" name="kind" value={team ? 'team' : 'room'} />
	<input type="hidden" name="not_agent" value="1" />
	{#each hidden as [k, val] (k)}<input type="hidden" name={k} value={val} />{/each}

	{#if Object.keys(errors).length}<p class="notice bad" role="alert"><Icon name="alert-triangle" size={18} />{t('post.err_fields')}</p>{/if}

	{#if !team}
	<div class="field">
		<span class="label" id="photos-l">{t('post.photos')}</span>
		<label class="drop" class:bad={errors.photos} class:has={thumbs.length > 0}>
			{#if thumbs.length}
				<span class="thumbs">{#each thumbs as src, i (src)}<img {src} alt="" class:cover={i === 0} />{/each}</span>
				<span class="again"><Icon name="camera" size={18} />{t('post.photos_change')}</span>
			{:else}
				<Icon name="camera" size={28} />
				<strong>{editing && photoCount ? t('post.photos_more', { n: photoCount }) : t('post.photos_add')}</strong>
				<span class="hint">{t('post.photos_hint2')}</span>
			{/if}
			<input name="photos" type="file" accept="image/*" multiple onchange={shrink} aria-labelledby="photos-l" aria-invalid={Boolean(errors.photos)} />
		</label>
		{#if resizing}<span class="hint" aria-live="polite">{t('post.photos_ready')}</span>{/if}
		{#if errors.photos}<span class="err" role="alert">{err('photos')}</span>{/if}
		{#if tooBig}<span class="err" role="alert">{t('upload.too_big')}</span>{/if}
	</div>

	{:else}
		<div class="field">
			<label for="team_size">{t('post.team_size')}</label>
			<select id="team_size" name="team_size" value={v('team_size', '3')} aria-invalid={Boolean(errors.team_size)}>
				{#each [2, 3, 4] as n (n)}<option value={String(n)}>{t('common.people_n', { n })}</option>{/each}
			</select>
			{#if errors.team_size}<span class="err">{err('team_size')}</span>{/if}
		</div>
	{/if}

	<div class="field">
		<label for="rent_share">{team ? t('post.budget_each') : t('post.rent')}</label>
		<div class="suffix">
			<input id="rent_share" name="rent_share" type="text" inputmode="numeric" autocomplete="off" defaultValue={v('rent_share')} aria-invalid={Boolean(errors.rent_share)} />
			<span>{t('post.tl_month')}</span>
		</div>
		{#if errors.rent_share}<span class="err">{err('rent_share')}</span>{/if}
		{#if !team}
		<div class="seg" role="radiogroup" aria-label={t('post.bills')}>
			<label class="choice"><input type="radio" name="bills_mode" value="included" bind:group={bills} />{t('post.bills_in')}</label>
			<label class="choice"><input type="radio" name="bills_mode" value="extra" bind:group={bills} />{t('post.bills_out')}</label>
		</div>
		{#if bills === 'extra'}
			<div class="suffix">
				<input id="bills_est" name="bills_est" type="text" inputmode="numeric" autocomplete="off" defaultValue={v('bills_est')} aria-label={t('post.bills_est')} placeholder={t('post.bills_est_short')} aria-invalid={Boolean(errors.bills_est)} />
				<span>{t('post.tl_month')}</span>
			</div>
		{/if}
		{/if}
	</div>

	<div class="field">
		<label for="district">{t('post.area')}</label>
		<select id="district" name="district" bind:value={district} aria-invalid={Boolean(errors.district)}>
			<option value="" disabled>{t('post.district_pick')}</option>
			{#each districts as d (d.name)}<option value={d.name}>{d.name}{d.closed ? ' *' : ''}</option>{/each}
		</select>
		{#if errors.district}<span class="err">{err('district')}</span>{/if}
		{#if closed || closedWarn}
			<p class="notice"><Icon name="alert-triangle" size={18} /><span>{t('post.closed_warn')}</span></p>
			<label class="switch small-switch"><span>{t('post.closed_ok')}</span><input type="checkbox" name="closed_ok" value="1" /></label>
		{/if}
	</div>

	{#if !team}
	<div class="field">
		<label for="exact_address">{t('post.address_main')} <span class="muted">({t('common.optional')})</span></label>
		<input id="exact_address" name="exact_address" type="text" autocomplete="street-address" defaultValue={v('exact_address')} />
		<span class="hint"><Icon name="lock" size={14} /> {t('post.address_main_hint')}</span>
	</div>

	<fieldset class="field">
		<legend>{t('post.ikamet')}</legend>
		<div class="choices">
			{#each ['lease', 'taahhut', 'no'] as const as k (k)}
				<label class="choice">
					<input type="radio" name="ikamet" value={k} checked={v('ikamet') === k} />
					<span>{t(`post.ik.${k}` as Key)}<small>{t(`ikamet.${k}_help` as Key)}</small></span>
				</label>
			{/each}
		</div>
		{#if errors.ikamet}<span class="err">{err('ikamet')}</span>{/if}
	</fieldset>

	{/if}

	<div class="field">
		<label for="move_in">{team ? t('post.move_in_team') : t('post.move_in')}</label>
		<input id="move_in" name="move_in" type="date" min={editing ? undefined : today} defaultValue={v('move_in')} aria-invalid={Boolean(errors.move_in)} />
		{#if errors.move_in}<span class="err">{err('move_in')}</span>{/if}
	</div>

	<label class="switch">
		<span>{t('post.women_only')}<small>{t('post.women_only_sub')}</small></span>
		<input type="checkbox" name="women_only" value="1" checked={v('women_only') === '1'} />
	</label>

	{#if team && !editing}
		<div class="field">
			<label for="note">{t('post.note_team')} <span class="muted">({t('common.optional')})</span></label>
			<textarea id="note" name="note" maxlength="400" defaultValue={v('note')} aria-invalid={Boolean(errors.note)}></textarea>
			{#if errors.note}<span class="err">{err('note')}</span>{/if}
		</div>
	{/if}

	{#if editing}
		<details class="more" open={Boolean(errors.university || errors.commute_min || errors.deposit || errors.min_stay_months || errors.note)}>
			<summary><span>{t('post.more')}</span><Icon name="chevron-down" size={20} /></summary>
			<div class="stack">
				<div class="field">
					<label for="neighborhood">{t('post.neighborhood')} <span class="muted">({t('common.optional')})</span></label>
					<input id="neighborhood" name="neighborhood" type="text" defaultValue={v('neighborhood')} />
				</div>
				<div class="field">
					<label for="university">{t('post.university')}</label>
					<select id="university" name="university" value={v('university')}>
						<option value="">{t('post.university_none')}</option>
						{#each universities as u (u)}<option value={u}>{u}</option>{/each}
					</select>
					{#if errors.university}<span class="err">{err('university')}</span>{/if}
				</div>
				<div class="field">
					<label for="commute_min">{t('post.commute')}</label>
					<input id="commute_min" name="commute_min" type="text" inputmode="numeric" defaultValue={v('commute_min')} aria-invalid={Boolean(errors.commute_min)} />
					{#if errors.commute_min}<span class="err">{err('commute_min')}</span>{/if}
				</div>
				<div class="field">
					<label for="deposit">{t('post.deposit')}</label>
					<input id="deposit" name="deposit" type="text" inputmode="numeric" defaultValue={v('deposit')} aria-invalid={Boolean(errors.deposit)} />
					{#if errors.deposit}<span class="err">{err('deposit')}</span>{/if}
				</div>
				<div class="field">
					<label for="min_stay_months">{t('post.min_stay')}</label>
					<input id="min_stay_months" name="min_stay_months" type="text" inputmode="numeric" defaultValue={v('min_stay_months')} aria-invalid={Boolean(errors.min_stay_months)} />
					{#if errors.min_stay_months}<span class="err">{err('min_stay_months')}</span>{/if}
				</div>
				<fieldset class="field">
					<legend>{team ? t('post.people_team') : t('post.people')}</legend>
					{#each people as p, i (i)}
						<div class="person">
							<input name="person_{i}_name" type="text" defaultValue={p.name} aria-label="{t('post.person_name')} {i + 1}" placeholder={t('post.person_name')} />
							<input name="person_{i}_university" type="text" defaultValue={p.uni} aria-label="{t('post.person_uni')} {i + 1}" placeholder={t('post.person_uni')} />
						</div>
					{/each}
				</fieldset>
				<div class="field">
					<label for="note">{t('post.note')}</label>
					<textarea id="note" name="note" maxlength="400" defaultValue={v('note')} aria-invalid={Boolean(errors.note)}></textarea>
					{#if errors.note}<span class="err">{err('note')}</span>{/if}
				</div>
			</div>
		</details>
	{/if}

	<p class="confirm">{team ? t('post.confirm_team') : t('post.confirm')}</p>

	<div class="bar">
		<div class="wrap">
			<button class="btn primary block" disabled={busy || resizing} data-testid="submit-post">{editing ? t('common.save') : team ? t('post.submit_team') : t('post.submit_room')}</button>
		</div>
	</div>
</form>

<style>
	.post {
		display: grid;
		gap: 24px;
	}
	.drop {
		position: relative;
		display: grid;
		justify-items: center;
		gap: 6px;
		padding: 28px 16px;
		border: 1px dashed var(--field);
		border-radius: var(--r-photo);
		background: var(--bg-2);
		text-align: center;
		cursor: pointer;
		font-weight: 400;
	}
	.drop.has {
		padding: 12px;
		justify-items: stretch;
		text-align: left;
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
	.drop:has(input:focus-visible) {
		outline: 3px solid var(--focus);
		outline-offset: 2px;
	}
	.thumbs {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 6px;
	}
	.thumbs img {
		aspect-ratio: 1;
		width: 100%;
		object-fit: cover;
		border-radius: 8px;
	}
	.thumbs img.cover {
		grid-column: span 2;
		grid-row: span 2;
	}
	.again {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin-top: 10px;
		font-weight: 600;
		color: var(--ink-2);
	}
	.field .seg,
	.field .seg + .suffix {
		margin-top: 4px;
	}
	.choice span {
		font-weight: 600;
	}
	.choice small {
		font-weight: 400;
	}
	.small-switch {
		min-height: 48px;
		font-weight: 500;
	}
	.more {
		border-top: 1px solid var(--line);
		border-bottom: 1px solid var(--line);
	}
	.more summary {
		list-style: none;
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 56px;
		font-weight: 600;
		cursor: pointer;
	}
	.more summary::-webkit-details-marker {
		display: none;
	}
	.more[open] summary :global(svg) {
		rotate: 180deg;
	}
	.more > .stack {
		padding-bottom: 20px;
	}
	.person {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.person + .person {
		margin-top: 8px;
	}
	.confirm {
		font-size: 0.875rem;
		color: var(--ink-2);
	}
</style>

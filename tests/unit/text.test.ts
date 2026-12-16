import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupPost, fitFacts } from '../../src/lib/server/text.ts';
import type { Listing } from '../../src/lib/server/listings.ts';

const room: Listing = {
	id: 'abc234', kind: 'room', user_id: 'u', status: 'active', district: 'Kadıköy', neighborhood: 'Göztepe',
	exact_address: 'Secret street 5', university: 'Marmara University', commute_min: 10, rent_share: 11000, deposit: 11000,
	bills_mode: 'extra', bills_est: 1500, move_in: '2027-02-01', min_stay_months: 6, ikamet: 'taahhut', women_only: 1,
	verified_women_only: 0, team_size: null, facts: JSON.stringify({ smoking: 'no', quiet: '23' }),
	people: JSON.stringify([{ name: 'Leila' }, { name: 'Mina' }]), note: null, video_checked_at: null,
	created_at: '2026-12-16 10:00:00', updated_at: '2026-12-16 10:00:00', filled_at: null
};

for (const lang of ['en', 'tr'] as const) {
	test(`group post (${lang}): 5 lines, link last, no phone, no address, short`, () => {
		const p = groupPost(room, lang, 'https://hamkhooneh.example', 'kad1');
		const lines = p.split('\n');
		assert.equal(lines.length, 5);
		assert.match(lines[4], /https:\/\/hamkhooneh\.example\/r\/abc234\?g=kad1$/);
		assert.ok(!/\+?\d[\d\s-]{8,}\d/.test(p.replace(/https?:\S+/, '')), 'phone-like number in post');
		assert.ok(!p.includes('Secret street'), 'exact address leaked');
		assert.ok(p.length < 300, `too long: ${p.length}`);
	});
}

test('fit facts: at most 2, clashes first, no score', () => {
	const f = fitFacts(room, { facts: { smoking: 'no', quiet: 'late' }, budget_max: 10000 });
	assert.equal(f.length, 2);
	assert.ok(f.every((x) => /clash|over/.test(x.key)));
	assert.ok(!JSON.stringify(f).includes('%'));
});

// Example rooms for the empty home page. They are labelled "Example" on screen, are not links,
// cannot be requested and never touch the database (D8: no fake records). Photos are the
// credited city photos, so nothing pretends to be a real room's interior. No post time, request count
// or verified mark either: those would be invented activity.
export const EXAMPLES = [
	{ id: 'ex1', district: 'Üsküdar', neighborhood: 'Altunizade', university: 'Marmara University', commute_min: 20, rent_share: 12000, bills_mode: 'extra' as const, bills_est: 1200, deposit: 12000, move_in: '2027-02-01', ikamet: 'lease' as const, women_only: 0, photos: [{ file: 'img:istanbul-skyline' }, { file: '' }, { file: '' }, { file: '' }], host: { first_name: 'Elif', phone_verified: false, student_verified_at: null } },
	{ id: 'ex2', district: 'Kadıköy', neighborhood: 'Moda', university: 'Marmara University', commute_min: 12, rent_share: 14500, bills_mode: 'included' as const, bills_est: null, deposit: 14500, move_in: '2027-01-15', ikamet: 'taahhut' as const, women_only: 1, photos: [{ file: 'img:istanbul-skyline' }, { file: '' }, { file: '' }], host: { first_name: 'Sara', phone_verified: false, student_verified_at: null } },
	{ id: 'ex3', district: 'Beşiktaş', neighborhood: 'Abbasağa', university: 'Bahçeşehir University', commute_min: 15, rent_share: 11000, bills_mode: 'extra' as const, bills_est: 900, deposit: null, move_in: '2027-03-01', ikamet: 'lease' as const, women_only: 0, photos: [{ file: 'img:istanbul-rooftops' }, { file: '' }, { file: '' }, { file: '' }, { file: '' }], host: { first_name: 'Reza', phone_verified: false, student_verified_at: null } }
];

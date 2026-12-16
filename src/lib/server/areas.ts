// Istanbul's 39 districts. "closed" = reported closed to new foreign residence
// registrations in 2026 (Türkiye Today, June 2026; no official statement found). Wording
// in the UI must stay "reported" and "check with your office" (PLAN risk 4).
export const DISTRICTS: { name: string; side: 'eu' | 'as'; closed?: boolean }[] = [
	{ name: 'Adalar', side: 'as' },
	{ name: 'Arnavutköy', side: 'eu' },
	{ name: 'Ataşehir', side: 'as' },
	{ name: 'Avcılar', side: 'eu' },
	{ name: 'Bağcılar', side: 'eu' },
	{ name: 'Bahçelievler', side: 'eu' },
	{ name: 'Bakırköy', side: 'eu' },
	{ name: 'Başakşehir', side: 'eu' },
	{ name: 'Bayrampaşa', side: 'eu' },
	{ name: 'Beşiktaş', side: 'eu' },
	{ name: 'Beykoz', side: 'as' },
	{ name: 'Beylikdüzü', side: 'eu' },
	{ name: 'Beyoğlu', side: 'eu' },
	{ name: 'Büyükçekmece', side: 'eu' },
	{ name: 'Çatalca', side: 'eu' },
	{ name: 'Çekmeköy', side: 'as' },
	{ name: 'Esenler', side: 'eu' },
	{ name: 'Esenyurt', side: 'eu', closed: true },
	{ name: 'Eyüpsultan', side: 'eu' },
	{ name: 'Fatih', side: 'eu', closed: true },
	{ name: 'Gaziosmanpaşa', side: 'eu' },
	{ name: 'Güngören', side: 'eu' },
	{ name: 'Kadıköy', side: 'as' },
	{ name: 'Kağıthane', side: 'eu' },
	{ name: 'Kartal', side: 'as' },
	{ name: 'Küçükçekmece', side: 'eu' },
	{ name: 'Maltepe', side: 'as' },
	{ name: 'Pendik', side: 'as' },
	{ name: 'Sancaktepe', side: 'as' },
	{ name: 'Sarıyer', side: 'eu' },
	{ name: 'Silivri', side: 'eu' },
	{ name: 'Sultanbeyli', side: 'as' },
	{ name: 'Sultangazi', side: 'eu' },
	{ name: 'Şile', side: 'as' },
	{ name: 'Şişli', side: 'eu' },
	{ name: 'Tuzla', side: 'as' },
	{ name: 'Ümraniye', side: 'as' },
	{ name: 'Üsküdar', side: 'as' },
	{ name: 'Zeytinburnu', side: 'eu' }
];

// Main campus district for universities with many international students. Used to search
// "near my campus" without district names (PLAN, Sara: "near my campus"). Commute times are
// never computed by us: the poster enters their own (D8).
export const UNIVERSITIES: { name: string; district: string }[] = [
	{ name: 'Altınbaş University', district: 'Bakırköy' },
	{ name: 'Bahçeşehir University (BAU)', district: 'Beşiktaş' },
	{ name: 'Boğaziçi University', district: 'Beşiktaş' },
	{ name: 'Galatasaray University', district: 'Beşiktaş' },
	{ name: 'Istanbul Aydın University', district: 'Küçükçekmece' },
	{ name: 'Istanbul Bilgi University', district: 'Eyüpsultan' },
	{ name: 'Istanbul Gelişim University', district: 'Avcılar' },
	{ name: 'Istanbul Kültür University', district: 'Bakırköy' },
	{ name: 'Istanbul Medipol University', district: 'Beykoz' },
	{ name: 'Istanbul Okan University', district: 'Tuzla' },
	{ name: 'Istanbul Technical University (ITU)', district: 'Sarıyer' },
	{ name: 'Istanbul University', district: 'Fatih' },
	{ name: 'Istanbul University-Cerrahpaşa', district: 'Avcılar' },
	{ name: 'Kadir Has University', district: 'Fatih' },
	{ name: 'Koç University', district: 'Sarıyer' },
	{ name: 'Marmara University', district: 'Kadıköy' },
	{ name: 'Mimar Sinan Fine Arts University', district: 'Beyoğlu' },
	{ name: 'Özyeğin University', district: 'Çekmeköy' },
	{ name: 'Sabancı University', district: 'Tuzla' },
	{ name: 'Üsküdar University', district: 'Üsküdar' },
	{ name: 'Yeditepe University', district: 'Ataşehir' },
	{ name: 'Yıldız Technical University', district: 'Beşiktaş' }
];

export function isDistrict(name: string): boolean {
	return DISTRICTS.some((d) => d.name === name);
}

export function isClosed(name: string): boolean {
	return DISTRICTS.some((d) => d.name === name && d.closed);
}

export function universityDistrict(name: string): string | undefined {
	return UNIVERSITIES.find((u) => u.name === name)?.district;
}

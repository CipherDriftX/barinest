// Where to go after signing in. Only same-origin paths: '/\\evil.com', '//evil.com' and
// '/.//evil.com' (which normalises to '//evil.com') all lead to another site and are refused.
export function safeNext(n: string | null | undefined): string {
	if (!n || !n.startsWith('/')) return '/';
	try {
		const u = new URL(n, 'http://h.invalid');
		return u.origin === 'http://h.invalid' && !u.pathname.startsWith('//') ? u.pathname + u.search : '/';
	} catch {
		return '/';
	}
}

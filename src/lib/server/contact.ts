// Where a message to one person goes. A real phone number gets WhatsApp when a WhatsApp sender
// exists (or in development). Everyone else gets it at their account's email: Google accounts
// have no phone. Nobody's address ever appears in a message to someone else.
import { hasPhone } from './auth.ts';
import { devDelivery, providerReady, send, type Channel } from './notify.ts';

export type Reachable = { phone: string; email: string | null };

export function reach(u: Reachable): { channel: Channel; to: string } | null {
	if (hasPhone(u.phone) && (providerReady('whatsapp') || devDelivery())) return { channel: 'whatsapp', to: u.phone };
	if (u.email && (providerReady('email') || devDelivery())) return { channel: 'email', to: u.email };
	return null;
}

// Sends one message to one person; false when there is no way to reach them.
export async function tell(u: Reachable, kind: string, body: string, subject: string): Promise<boolean> {
	const r = reach(u);
	if (!r) return false;
	return send(r.channel, r.to, kind, r.channel === 'email' ? `${body}\n\nBarinest` : body, subject);
}

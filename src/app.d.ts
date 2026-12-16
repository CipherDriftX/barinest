import type { User } from '#lib/server/auth.ts';
import type { Lang } from '#lib/i18n/index.ts';

declare global {
	namespace App {
		interface Locals {
			user: User | null;
			lang: Lang;
			visitor: string;
			isOperator: boolean;
		}
	}
}

export {};

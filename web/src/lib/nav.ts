import { resolve } from '$app/paths';
import { localizeHref } from '#lib/paraglide/runtime.js';
import { m } from '#lib/paraglide/messages.js';
import { notebookIndex } from './code/index';
import { aeu, cycles, diameter, makams, tonnetz } from './data';

/** resolve() yol kimliklerini (app) grubuyla bekler. Burada düz yol adları kullanılır. */
export const resolvePath = resolve as unknown as (path: string) => string;

export type RouteId =
	| '/'
	| '/tonnetz'
	| '/torus'
	| '/aeu'
	| '/cevrimler'
	| '/cap'
	| '/makamlar'
	| '/sunum'
	| '/kod'
	| `/kod/defter/${string}`
	| `/kod/kaynak/${string}`;

/**
 * Site içi bağlantı. Herkese açık yapıda dil öneki eklenir (/en/...).
 * Çevrim dışı yapıda adresler #/ ile başlar ve dil yerel depodan okunur.
 */
export function href(path: RouteId, query = ''): string {
	return resolvePath(__OFFLINE__ ? path : localizeHref(path)) + query;
}

/** Bir tanımın kaynak sayfasındaki adresi. ref: "plr.cycle" ya da "core.Tonnetz.tet". */
export function refHref(ref: string): string {
	const dot = ref.indexOf('.');
	return href(`/kod/kaynak/${ref.slice(0, dot)}`, `?s=${encodeURIComponent(ref.slice(dot + 1))}`);
}

/**
 * Gezinme öğeleri. figure, sayfanın veri dosyasından gelen ana sayısıdır
 * (elle girilmez) ve başlıklarda büyük rakam olarak kullanılır.
 */
export const pages = [
	{ id: '/tonnetz', label: () => m.nav_tonnetz(), figure: String(tonnetz['53'].N) },
	{ id: '/torus', label: () => m.nav_torus(), figure: String(tonnetz['53'].euler) },
	{ id: '/aeu', label: () => m.nav_aeu(), figure: String(aeu.total) },
	{ id: '/cevrimler', label: () => m.nav_cevrimler(), figure: String(cycles['53'].PL.length) },
	{ id: '/cap', label: () => m.nav_cap(), figure: String(diameter['53'].diameter) },
	{
		id: '/makamlar',
		label: () => m.nav_makamlar(),
		figure: String(Object.keys(makams.makams).length)
	},
	{ id: '/kod', label: () => m.nav_kod(), figure: String(notebookIndex.length) }
] as const satisfies readonly { id: RouteId; label: () => string; figure: string }[];

import type { Reroute } from '@sveltejs/kit/hooks';
import { deLocalizeUrl } from '#lib/paraglide/runtime.js';

// Herkese açık yapıda /en/... adresleri aynı sayfalara yönlenir.
// Çevrim dışı yapıda dil adreste taşınmaz, yönlendirme değişmez.
export const reroute: Reroute = (request) =>
	__OFFLINE__ ? undefined : deLocalizeUrl(request.url).pathname;

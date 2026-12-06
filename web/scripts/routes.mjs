// build/ içindeki ön işlenmiş sayfaların adreslerini listeler.
// Site haritası (sitemap.mjs) ve dış istek denetimi (external-requests.mjs) bu listeyi kullanır.
import { existsSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const build = join(root, 'build');
const SKIP = new Set(['404.html']);

function* htmlFiles(dir) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) {
			if (entry.name !== '_app') yield* htmlFiles(path);
		} else if (entry.name.endsWith('.html')) yield path;
	}
}

/** build/aeu.html -> /aeu, build/index.html -> /, build/en.html -> /en */
function route(file) {
	const rel = relative(build, file).split(sep).join('/');
	if (SKIP.has(rel)) return null;
	const path = '/' + rel.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
	return path.length > 1 ? path.replace(/\/$/, '') : '/';
}

/** Yapıdaki bütün sayfa adresleri (sıralı). Yapı üretilmemişse boş liste. */
export function builtRoutes() {
	if (!existsSync(build)) return [];
	return [...htmlFiles(build)].map(route).filter(Boolean).sort();
}

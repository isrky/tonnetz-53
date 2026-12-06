// build/ içindeki ön işlenmiş sayfalardan build/sitemap.xml üretir (bun run build sonunda çalışır).
// Her sayfa, Türkçe ve İngilizce karşılıklarıyla birlikte yazılır.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const build = join(root, 'build');
const site = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'));
const LOCALES = ['tr', 'en'];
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

const routes = new Set([...htmlFiles(build)].map(route).filter(Boolean));
const isEnglish = (r) => r === '/en' || r.startsWith('/en/');
const english = (r) => (r === '/' ? '/en' : `/en${r}`);
const base = [...routes].filter((r) => !isEnglish(r)).sort();

const url = (path) => site.url + path;
const entries = base.flatMap((r) => {
	const versions = { tr: r, ...(routes.has(english(r)) ? { en: english(r) } : {}) };
	const links = LOCALES.filter((l) => versions[l])
		.map((l) => `\t\t<xhtml:link rel="alternate" hreflang="${l}" href="${url(versions[l])}" />`)
		.join('\n');
	return Object.values(versions).map(
		(path) => `\t<url>\n\t\t<loc>${url(path)}</loc>\n${links}\n\t</url>`
	);
});

writeFileSync(
	join(build, 'sitemap.xml'),
	`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`
);
console.log(`yazıldı: build/sitemap.xml (${entries.length} adres)`);

// bun run build sonunda çalışır: build/robots.txt ve build/sitemap.xml dosyalarını üretir.
// site.json içinde indexable false iken sayfalar noindex taşır. Bu durumda site haritası
// üretilmez ve robots.txt onu göstermez. Değer true olunca ikisi de kendiliğinden gelir.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build, builtRoutes, root } from './routes.mjs';

const site = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'));
const LOCALES = ['tr', 'en'];
const sitemapPath = join(build, 'sitemap.xml');

const robots = [
	site.indexable
		? '# Tarama ve dizine ekleme serbesttir.'
		: '# Tarama serbesttir. Sayfalar noindex etiketi taşıdığı için dizine eklenmez (site.json).',
	'User-agent: *',
	'Disallow:',
	...(site.indexable ? ['', `Sitemap: ${site.url}/sitemap.xml`] : [])
];
writeFileSync(join(build, 'robots.txt'), robots.join('\n') + '\n');
console.log('yazıldı: build/robots.txt');

if (!site.indexable) {
	rmSync(sitemapPath, { force: true });
	console.log('site haritası üretilmedi: site.json içinde indexable false');
} else {
	const routes = new Set(builtRoutes());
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
		sitemapPath,
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`
	);
	console.log(`yazıldı: build/sitemap.xml (${entries.length} adres)`);
}

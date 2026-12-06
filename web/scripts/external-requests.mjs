// Dış istek denetimi: verilen adresteki sayfaların yaptığı bütün istekleri listeler ve
// başka bir alan adına gideni hata sayar. Yayın sonrası adımdır (brif 8.2, CLAUDE.md).
//
//   bun run check:external                         -> site.json içindeki adres
//   bun run check:external http://localhost:4173   -> yerel önizleme
//
// Sayfa listesi önce <adres>/sitemap.xml dosyasından, o yoksa yerel yapıdan (build/) okunur.
// İkisi de yoksa yalnız ana sayfa açılır ve betik bunu uyarı olarak yazar.
// Cloudflare'in yayın sırasında eklediği istekler (ölçüm betiği, /cdn-cgi/ adresleri) de hata sayılır.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { builtRoutes } from './routes.mjs';

const site = JSON.parse(readFileSync(new URL('../site.json', import.meta.url), 'utf8'));
const origin = new URL(process.argv[2] ?? site.url).origin;

const browser = await chromium.launch(
	process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}
);
const context = await browser.newContext();

/** Denetlenecek sayfalar ve listenin nereden geldiği. */
async function pageList() {
	try {
		const response = await context.request.get(`${origin}/sitemap.xml`);
		if (response.ok()) {
			const paths = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
				(match) => new URL(match[1]).pathname
			);
			if (paths.length > 0) return { paths, source: `${origin}/sitemap.xml` };
		}
	} catch {
		// Site haritası okunamadı, yerel yapıya bakılır.
	}
	const local = builtRoutes();
	if (local.length > 0) return { paths: local, source: 'yerel yapı (build/)' };
	return { paths: ['/'], source: null };
}

const { paths, source } = await pageList();
if (source) console.log(`Sayfa listesi: ${source}, ${paths.length} sayfa\n`);
else
	console.warn(
		'UYARI: Site haritası da yerel yapı da bulunamadı. Yalnız ana sayfa denetlenecek.\n' +
			'Bütün sayfalar için önce `bun run build` çalıştırın.\n'
	);

const problems = [];
let total = 0;
for (const path of paths) {
	const page = await context.newPage();
	const seen = [];
	page.on('request', (request) => seen.push({ method: request.method(), url: request.url() }));
	page.on('requestfailed', (request) => problems.push(`${path}: başarısız istek ${request.url()}`));
	page.on('response', (response) => {
		if (response.status() >= 400) problems.push(`${path}: ${response.status()} ${response.url()}`);
	});
	await page.goto(origin + path, { waitUntil: 'networkidle' });
	await page.waitForTimeout(500);
	for (const { method, url } of seen) {
		if (!/^https?:/.test(url)) continue;
		total++;
		const target = new URL(url);
		if (target.origin !== origin) problems.push(`${path}: dış istek ${method} ${url}`);
		else if (target.pathname.startsWith('/cdn-cgi/'))
			problems.push(`${path}: barındırıcının eklediği istek ${method} ${url}`);
	}
	console.log(`${path}: ${seen.length} istek`);
	await page.close();
}
await browser.close();

if (problems.length > 0) {
	console.error(`\n${problems.length} sorun:`);
	for (const problem of [...new Set(problems)]) console.error(`  ${problem}`);
	process.exit(1);
}
console.log(
	`\nSorun yok: ${paths.length} sayfadaki ${total} isteğin hepsi ${origin} adresine gitti.` +
		(source ? '' : ' Yalnız ana sayfa denetlendi.')
);

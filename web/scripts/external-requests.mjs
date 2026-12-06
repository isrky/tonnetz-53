// Dış istek denetimi: verilen adresteki sayfaların yaptığı bütün istekleri listeler ve
// başka bir alan adına gideni hata sayar. Yayın sonrası adımdır (brif 8.2, CLAUDE.md).
//
//   bun run check:external                         -> site.json içindeki adres
//   bun run check:external http://localhost:4173   -> yerel önizleme
//
// Sayfa listesi <adres>/sitemap.xml dosyasından okunur. Site haritası yoksa yalnız ana sayfa açılır.
// Cloudflare'in yayın sırasında eklediği istekler (ölçüm betiği, /cdn-cgi/ adresleri) de hata sayılır.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const site = JSON.parse(readFileSync(new URL('../site.json', import.meta.url), 'utf8'));
const origin = new URL(process.argv[2] ?? site.url).origin;

const browser = await chromium.launch(
	process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}
);
const context = await browser.newContext();

async function pageList() {
	try {
		const response = await context.request.get(`${origin}/sitemap.xml`);
		if (!response.ok()) return ['/'];
		const paths = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
			(match) => new URL(match[1]).pathname
		);
		return paths.length > 0 ? paths : ['/'];
	} catch {
		return ['/'];
	}
}

const problems = [];
let total = 0;
for (const path of await pageList()) {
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
console.log(`\nSorun yok: ${total} isteğin hepsi ${origin} adresine gitti.`);

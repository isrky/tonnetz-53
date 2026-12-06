// Görsel denetim için ekran görüntüsü alır.
// Kullanım: node scripts/shot.mjs <çıktı klasörü> <url> [ad] [genişlik] [yükseklik] [tema]
import { chromium } from 'playwright';

const [out, url, name = 'shot', width = '1920', height = '1080', theme = 'tonnetz'] =
	process.argv.slice(2);
// NixOS'ta Playwright tarayıcı sürümü pakettekinden farklı olabilir. PW_CHROMIUM ile yol verilebilir.
// Başsız kipte WebGL (torus) için yazılım çizici kullanılır.
const browser = await chromium.launch({
	...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}),
	args: ['--ozone-platform=headless', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
});
const context = await browser.newContext({
	viewport: { width: Number(width), height: Number(height) },
	offline: url.startsWith('file:')
});
const page = await context.newPage();
const external = [];
page.on('request', (r) => {
	if (/^https?:/.test(r.url()) && !r.url().includes('localhost')) external.push(r.url());
});
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
await page.addInitScript((t) => localStorage.setItem('tonnetz-theme', t), theme);
await page.goto(url);
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/${name}.png` });
const overflow = await page.evaluate(
	() => document.documentElement.scrollWidth > document.documentElement.clientWidth
);
console.log(JSON.stringify({ name, title: await page.title(), overflow, external, errors }));
await browser.close();

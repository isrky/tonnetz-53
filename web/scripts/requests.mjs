// Bir sayfanın yaptığı bütün istekleri ve başarısız olanları listeler.
import { chromium } from 'playwright';
const browser = await chromium.launch(
	process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}
);
const page = await browser.newPage();
page.on('response', (r) => r.status() >= 400 && console.log(r.status(), r.url()));
page.on('requestfailed', (r) => console.log('FAILED', r.url()));
await page.goto(process.argv[2]);
await page.waitForTimeout(800);
await browser.close();

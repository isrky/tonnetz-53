// Paylaşım ön izleme görseli: giriş sayfasındaki kafes şeklinden static/og.png üretir (1200×630).
// Önce `bun run build && bun run preview` çalışıyor olmalıdır.
//   bun run og [adres]      (varsayılan: http://localhost:4173)
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const origin = process.argv[2] ?? 'http://localhost:4173';
const out = fileURLToPath(new URL('../static/og.png', import.meta.url));

const browser = await chromium.launch(
	process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}
);
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(origin, { waitUntil: 'networkidle' });
// Kafes şekli görüntü alanını kaplayacak biçimde öne alınır. Sayfanın kendi stilleri korunur.
await page
	.locator('main figure svg')
	.first()
	.evaluate((svg) => {
		svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
		Object.assign(svg.style, {
			position: 'fixed',
			inset: '0',
			width: '100vw',
			height: '100vh',
			maxWidth: 'none',
			maxHeight: 'none',
			zIndex: '9999',
			background: getComputedStyle(document.body).backgroundColor
		});
	});
await page.screenshot({ path: out });
await browser.close();
console.log(`yazıldı: ${out}`);

// Uçtan uca denetim: her sayfa iki dilde ve iki yapıda açılır, dış istek yapılmaz.
// Beklenen sayılar data/ dosyalarından okunur, elle yazılmaz.
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import aeu from '../../data/aeu.json' with { type: 'json' };
import code from '../../data/code-index.json' with { type: 'json' };
import tonnetz from '../../data/tonnetz.json' with { type: 'json' };
import site from '../site.json' with { type: 'json' };
import kodTr from '../messages/tr/kod.json' with { type: 'json' };

const aeuNotebook = code.notebooks.find((n) => n.brief === '4.1')!;
const notebookRoute = `/kod/defter/${aeuNotebook.slug}`;
const sourceRoute = `/kod/kaynak/${code.files[0].slug}`;
const routes = [
	'/',
	'/tonnetz',
	'/torus',
	'/aeu',
	'/cevrimler',
	'/cap',
	'/makamlar',
	'/sunum',
	'/kod',
	notebookRoute,
	sourceRoute
];
const offlineFile = pathToFileURL(
	fileURLToPath(new URL('../build-offline/index.html', import.meta.url))
).href;

type Locale = 'tr' | 'en';

function watch(page: Page) {
	const problems: string[] = [];
	page.on('pageerror', (e) => problems.push(`hata: ${e}`));
	page.on('console', (msg) => msg.type() === 'error' && problems.push(`konsol: ${msg.text()}`));
	page.on('request', (r) => {
		const url = r.url();
		if (/^https?:/.test(url) && !url.startsWith('http://localhost'))
			problems.push(`dış istek: ${url}`);
	});
	return problems;
}

/** Sayfayı projenin yapısına göre açar. */
async function open(page: Page, project: string, route: string, locale: Locale = 'tr') {
	if (project === 'offline') {
		await page.addInitScript((l) => localStorage.setItem('PARAGLIDE_LOCALE', l), locale);
		await page.goto(`${offlineFile}#${route}`);
	} else {
		await page.goto(locale === 'en' ? `/en${route === '/' ? '' : route}` : route);
	}
	await expect(page.locator('h1').first()).toBeVisible();
	// Tuş ve tıklama dinleyicileri bağlanmadan etkileşime geçilmez (kök +layout.svelte).
	await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
}

for (const locale of ['tr', 'en'] as const) {
	for (const route of routes) {
		test(`${locale} ${route} açılır`, async ({ page }, info) => {
			const problems = watch(page);
			await open(page, info.project.name, route, locale);
			await expect(page.locator('html')).toHaveAttribute('lang', locale);
			await expect(page).toHaveTitle(/\S/);
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth > document.documentElement.clientWidth
			);
			expect(overflow).toBe(false);
			expect(problems).toEqual([]);
		});
	}
}

test('bulunamayan adres iki dilde ana sayfaya bağlanan hata sayfasını gösterir', async ({
	page
}, info) => {
	test.skip(info.project.name === 'offline', 'Çevrim dışı yapıda adres çubuğu kullanılmaz.');
	const response = await page.goto('/olmayan-sayfa');
	expect(response?.status()).toBe(404);
	await expect(page.locator('h1')).toBeVisible();
	await expect(page.locator('main a[hreflang="tr"]')).toHaveAttribute('href', '/');
	await expect(page.locator('main a[hreflang="en"]')).toHaveAttribute('href', '/en');
});

test('her sayfa kanonik adres ve dil bağlantıları taşır', async ({ page }, info) => {
	test.skip(info.project.name === 'offline', 'Çevrim dışı yapıda adres etiketi üretilmez.');
	await page.goto('/en/aeu');
	await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${site.url}/en/aeu`);
	await expect(page.locator('link[hreflang="tr"]')).toHaveAttribute('href', `${site.url}/aeu`);
	await expect(page.locator('link[hreflang="en"]')).toHaveAttribute('href', `${site.url}/en/aeu`);
	await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
		'content',
		`${site.url}/og.png`
	);
	await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(
		site.indexable ? 0 : 1
	);
});

test('gezinme bütün sayfalara ulaşır', async ({ page }, info) => {
	await open(page, info.project.name, '/');
	// Dar ekranda sayfa bağlantıları çekmecededir. Çekmece her tıklamadan sonra kapanır.
	const opener = page.locator('label[for="page-drawer"].drawer-button');
	const inDrawer = await opener.isVisible();
	const nav = inDrawer ? page.locator('.drawer-side aside') : page.getByRole('navigation').first();
	const reveal = async () => {
		if (!inDrawer) return;
		await opener.click();
		await expect(nav.getByRole('link').first()).toBeVisible();
	};
	await reveal();
	const count = await nav.getByRole('link').count();
	expect(count).toBeGreaterThanOrEqual(6);
	for (let i = 0; i < count; i++) {
		if (i > 0) await reveal();
		await nav.getByRole('link').nth(i).click();
		await expect(page.locator('h1').first()).toBeVisible();
	}
});

test('bir üçgene tıklayınca akor ve üç komşusu işaretlenir', async ({ page }, info) => {
	await open(page, info.project.name, '/tonnetz');
	const triangles = page.locator('svg polygon[role="button"]');
	await triangles.first().click();
	// Seçilen akor ile P, L, R komşuları: dört farklı akor basılı görünür.
	const pressed = await page
		.locator('svg polygon[role="button"][aria-pressed="true"]')
		.evaluateAll((els) => new Set(els.map((el) => el.getAttribute('aria-label'))).size);
	expect(pressed).toBe(4);
});

test('AEU sayfası zincirdeki akor sayısını gösterir', async ({ page }, info) => {
	await open(page, info.project.name, '/aeu');
	await expect(page.getByText(String(aeu.total), { exact: true }).first()).toBeVisible();
});

test('sunum ok tuşlarıyla ilerler', async ({ page }, info) => {
	const problems = watch(page);
	await open(page, info.project.name, '/sunum');
	const first = await page.locator('h1').textContent();
	const seen = new Set([first]);
	for (let i = 0; i < 8; i++) {
		const previous = await page.locator('h1').textContent();
		await page.keyboard.press('ArrowRight');
		await expect(page.locator('h1')).not.toHaveText(previous!);
		seen.add(await page.locator('h1').textContent());
	}
	expect(seen.size).toBe(9);
	await expect(page.locator('[aria-current="step"]')).toContainText('9');
	await page.keyboard.press('Home');
	await expect(page.locator('h1')).toHaveText(first!);
	expect(first).toContain(String(tonnetz['53'].N));
	expect(problems).toEqual([]);
});

test('kod dizini bütün defterlere ve kaynak dosyalarına bağlanır', async ({ page }, info) => {
	await open(page, info.project.name, '/kod');
	const main = page.locator('main');
	for (const nb of code.notebooks)
		await expect(main.locator(`a[href*="defter/${nb.slug}"]`).first()).toBeVisible();
	for (const file of code.files)
		await expect(main.locator(`a[href*="kaynak/${file.slug}"]`).first()).toBeVisible();
});

test('defterdeki işlev adı kaynak sayfasındaki tanıma götürür', async ({ page }, info) => {
	const problems = watch(page);
	await open(page, info.project.name, notebookRoute);
	// Hazırlık hücresi kapalıdır. İlk görünür bağlantı bir hesap hücresindedir.
	const link = page.locator('main pre a:visible').first();
	const name = (await link.textContent())!;
	await link.click();
	await expect(page).toHaveURL(/kod\/kaynak\//);
	const marked = page.locator('main header', { hasText: kodTr.kod_selected });
	await expect(marked).toHaveCount(1);
	await expect(marked.locator('h2')).toContainText(name);
	await expect(marked).toBeInViewport();
	expect(problems).toEqual([]);
});

test('keşif sayfası kendi defterine bağlanır', async ({ page }, info) => {
	await open(page, info.project.name, '/aeu');
	await page.locator(`main a[href*="defter/${aeuNotebook.slug}"]`).click();
	await expect(page.locator('h1')).toContainText(aeuNotebook.title.tr.replace(/^\d+\.\s*/, ''));
	// Defter kayıtlı çıktıları ve şekilleri gösterir.
	await expect(page.locator('main figure img')).toHaveCount(aeuNotebook.figures);
});

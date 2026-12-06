import { defineConfig } from '@playwright/test';

// İki proje: herkese açık yapı (yerel sunucu) ve çevrim dışı tek dosya (file://).
// NixOS'ta tarayıcı yolu PW_CHROMIUM ile verilir (README).
const launchOptions = {
	...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}),
	// Başsız kipte WebGL (torus) için yazılım çizici.
	args: ['--ozone-platform=headless', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
};

export default defineConfig({
	testDir: 'e2e',
	testMatch: '**/*.e2e.ts',
	webServer: {
		// Sıra önemli: önizleme son yapıyı sunar, bu yüzden herkese açık yapı en son üretilir.
		command: 'bun run build:offline && bun run build && bun run preview',
		port: 4173,
		reuseExistingServer: true,
		timeout: 300_000
	},
	use: { launchOptions, viewport: { width: 1280, height: 720 } },
	projects: [
		{ name: 'public', use: { baseURL: 'http://localhost:4173' } },
		// Brif 8.2: projeksiyon (1920×1080) ve telefon (390×844) görünümleri.
		{
			name: 'public-wide',
			use: { baseURL: 'http://localhost:4173', viewport: { width: 1920, height: 1080 } }
		},
		{
			name: 'public-narrow',
			use: { baseURL: 'http://localhost:4173', viewport: { width: 390, height: 844 } }
		},
		{ name: 'offline', use: { offline: true } }
	]
});

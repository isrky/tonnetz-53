import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { page_data } from '@mdsvex/plugin-page-data';
import { external_links } from '@mdsvex/plugin-external-links';
import { toc } from '@mdsvex/plugin-toc';
import { anchors } from '@mdsvex/plugin-anchors';
import { figures } from '@mdsvex/plugin-figures';
import { code_blocks } from '@mdsvex/plugin-code-blocks';
import { mdsvex } from 'mdsvex';
import { enhancedImages } from '@sveltejs/enhanced-img';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

// İki yapı hedefi (brif 8.2):
//   bun run build          -> build/          herkese açık site, ön işlenmiş sayfalar
//   bun run build:offline  -> build-offline/  çift tıklamayla (file://) açılan tek dosyalık sürüm
const offline = process.env.TONNETZ_OFFLINE === '1';

export default defineConfig({
	define: { __OFFLINE__: JSON.stringify(offline) },
	server: { fs: { allow: ['..'] } },
	// Çevrim dışı sürümde yazı tipleri dahil bütün varlıklar HTML dosyasına gömülür.
	build: offline ? { assetsInlineLimit: Number.MAX_SAFE_INTEGER } : {},
	plugins: [
		mdsvex({
			heading_ids: true,
			unwrap_images: true,
			plugins: [code_blocks(), figures(), anchors(), toc(), external_links(), page_data()]
		}),
		enhancedImages(),
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: offline
				? adapter({ pages: 'build-offline', assets: 'build-offline', fallback: 'index.html' })
				: // 404.html: bulunamayan adreslerde sunulan hata sayfası (wrangler.jsonc).
					adapter({ fallback: '404.html' }),
			...(offline
				? {
						router: { type: 'hash' as const },
						output: { bundleStrategy: 'inline' as const }
					}
				: {})
		}),

		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			emitTsDeclarations: true,
			// Çevrim dışı sürümde adres çubuğu kullanılamaz, dil yerel depodan okunur.
			strategy: offline ? ['localStorage', 'baseLocale'] : ['url', 'baseLocale']
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},

			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});

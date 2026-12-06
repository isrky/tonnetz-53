<script lang="ts">
	// Hata sayfası. Herkese açık yapıda 404.html olarak üretilir ve bulunamayan adreslerde sunulur.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { resolvePath } from '#lib/nav.js';
	import { locales, localizeHref } from '#lib/paraglide/runtime.js';

	const notFound = $derived(page.status === 404);
	const homes = locales.map((locale) => ({
		locale,
		href: resolvePath(__OFFLINE__ ? '/' : localizeHref('/', { locale }).replace(/(.)\/$/, '$1')),
		label: locale === 'tr' ? m.error_home_tr() : m.error_home_en()
	}));
</script>

<svelte:head>
	<title>{notFound ? m.error_not_found_title() : m.error_title()} · {m.site_name()}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-5 py-16 sm:px-8">
	<p class="font-display text-8xl leading-none font-bold tabular-nums">{page.status}</p>
	<h1 class="font-display text-4xl font-semibold text-balance">
		{notFound ? m.error_not_found_title() : m.error_title()}
	</h1>
	<p class="max-w-prose text-lg leading-relaxed text-base-content/80">
		{notFound ? m.error_not_found_text() : m.error_text()}
	</p>
	<ul class="flex flex-wrap gap-3">
		{#each homes as home (home.locale)}
			<li>
				<a href={home.href} hreflang={home.locale} lang={home.locale} class="btn btn-lg">
					{home.label}
				</a>
			</li>
		{/each}
	</ul>
</main>

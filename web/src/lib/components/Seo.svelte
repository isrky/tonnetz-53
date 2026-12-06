<script lang="ts">
	// Arama motoru ve paylaşım için başlık, açıklama, kanonik adres ve dil bağlantıları.
	// Dış kaynak yüklenmez. Ön izleme görseli yerel dosyadır (static/og.png).
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import {
		baseLocale,
		deLocalizeHref,
		getLocale,
		locales,
		localizeHref
	} from '#lib/paraglide/runtime.js';
	import site from '../../../site.json';

	type Props = {
		/** Sayfa başlığı. Site adı sona eklenir. */
		title: string;
		description?: string;
		/** true ise başlık olduğu gibi kullanılır (giriş sayfası). */
		bare?: boolean;
	};

	let { title: pageTitle, description = m.site_description(), bare = false }: Props = $props();
	const title = $derived(bare ? pageTitle : `${pageTitle} · ${m.site_name()}`);

	/** Open Graph dil kodları. */
	const ogLocale: Record<string, string> = { tr: 'tr_TR', en: 'en_GB' };

	// Çevrim dışı yapıda adres file:// olduğu için adres taşıyan etiketler üretilmez.
	const path = $derived(__OFFLINE__ ? '/' : deLocalizeHref(page.url.pathname));
	const absolute = (locale: (typeof locales)[number]) => {
		const href = localizeHref(path, { locale });
		return site.url + (href === '/' ? '/' : href.replace(/\/$/, ''));
	};
	const locale = $derived(getLocale());
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={m.site_name()} />
	{#if !__OFFLINE__}
		{#if !site.indexable}
			<meta name="robots" content="noindex" />
		{/if}
		<link rel="canonical" href={absolute(locale)} />
		{#each locales as l (l)}
			<link rel="alternate" hreflang={l} href={absolute(l)} />
		{/each}
		<link rel="alternate" hreflang="x-default" href={absolute(baseLocale)} />
		<meta property="og:url" content={absolute(locale)} />
		<meta property="og:locale" content={ogLocale[locale]} />
		{#each locales.filter((l) => l !== locale) as l (l)}
			<meta property="og:locale:alternate" content={ogLocale[l]} />
		{/each}
		<meta property="og:image" content="{site.url}/og.png" />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta property="og:image:alt" content={m.og_image_alt()} />
		<meta name="twitter:card" content="summary_large_image" />
	{/if}
</svelte:head>

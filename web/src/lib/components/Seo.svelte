<script lang="ts">
	// Arama motoru ve paylaşım için başlık ve açıklama. Dış kaynak yüklenmez.
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		/** Sayfa başlığı. Site adı sona eklenir. */
		title: string;
		description?: string;
		/** true ise başlık olduğu gibi kullanılır (giriş sayfası). */
		bare?: boolean;
	};

	let { title: pageTitle, description = m.site_description(), bare = false }: Props = $props();
	const title = $derived(bare ? pageTitle : `${pageTitle} · ${m.site_name()}`);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={m.site_name()} />
</svelte:head>

<script lang="ts">
	import { onMount } from 'svelte';
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { prefs } from '#lib/prefs.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Kök yollar file:// altında çözülmez. Çevrim dışı sürüm yalnız gömülü SVG'yi kullanır.
	const offline = __OFFLINE__;

	onMount(() => {
		prefs.load();
		document.documentElement.lang = getLocale();
		// Sayfa etkileşime hazır: bütün bileşenler bağlandı. Uçtan uca testler bu işareti bekler.
		document.documentElement.dataset.ready = 'true';
	});
</script>

<svelte:head>
	{#if !offline}
		<link rel="icon" href="/favicon.ico" sizes="32x32" />
		<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	{/if}
	<link rel="icon" href={favicon} type="image/svg+xml" />
</svelte:head>

{@render children()}

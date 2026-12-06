<script lang="ts">
	import { onMount } from 'svelte';
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { prefs } from '#lib/prefs.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => {
		prefs.load();
		document.documentElement.lang = getLocale();
		// Sayfa etkileşime hazır: bütün bileşenler bağlandı. Uçtan uca testler bu işareti bekler.
		document.documentElement.dataset.ready = 'true';
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}

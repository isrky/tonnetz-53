<script lang="ts">
	// Bilinmeyen defter ya da dosya adı için açıklamalı boş durum.
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Seo from '#lib/components/Seo.svelte';
	import { href } from '#lib/nav.js';
	import { m } from '#lib/paraglide/messages.js';
</script>

<Seo title={m.kod_not_found_title()} />

<section class="flex flex-col items-start gap-4 px-5 py-12 sm:px-8">
	<h1 class="font-display text-4xl font-semibold">{m.kod_not_found_title()}</h1>
	<p class="text-lg text-base-content/80">{m.kod_not_found_text()}</p>
	<a href={href('/kod')} class="btn">
		<ArrowLeft class="size-4" aria-hidden="true" />
		{m.kod_back()}
	</a>
</section>

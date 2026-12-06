<script lang="ts">
	// Keşif sayfalarının ortak iskeleti.
	// Sol: büyük rakam, başlık ve denetimler. Sağ: şekil alanı, sağ kenara kadar uzanır.
	import FileCode from '@lucide/svelte/icons/file-code';
	import type { Snippet } from 'svelte';
	import { notebookIndex } from '#lib/code/index.js';
	import { pick } from '#lib/code/types.js';
	import { href } from '#lib/nav.js';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		/** Sayfanın veri dosyasından gelen ana sayısı. Elle yazılmaz. */
		figure: string;
		title: string;
		lede: string;
		/** Denetimler ve açıklamalar (sol sütun). */
		rail: Snippet;
		/** Şekil alanı (sağ sütun). */
		children: Snippet;
		/** Şeklin altında tam genişlikte ek içerik (tablolar gibi). */
		below?: Snippet;
		/** Başlığın üstünde gösterilecek içerik (konum satırı gibi). */
		before?: Snippet;
		/** Bu sayfadaki sayıları hesaplayan defterin kısa adı. Verilirse deftere bağlantı eklenir. */
		notebook?: string;
	};

	let { figure, title, lede, rail, children, below, before, notebook }: Props = $props();
	const source = $derived(notebookIndex.find((n) => n.slug === notebook));
</script>

<div class="grid lg:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">
	<section class="flex flex-col gap-6 border-base-content px-5 py-8 sm:px-8 lg:border-r-[1.5px]">
		{@render before?.()}
		<header class="flex flex-col gap-3">
			<p
				class="font-display text-8xl leading-none font-bold tracking-tight text-primary tabular-nums xl:text-9xl"
				aria-hidden="true"
			>
				{figure}
			</p>
			<h1 class="font-display text-3xl leading-tight font-semibold xl:text-4xl">{title}</h1>
			<p class="text-lg leading-relaxed text-base-content/80">{lede}</p>
		</header>
		{@render rail()}
		{#if source}
			<p class="border-t-[1.5px] border-base-content pt-4">
				<a href={href(`/kod/defter/${source.slug}`)} class="inline-flex link items-start gap-2">
					<FileCode class="mt-1 size-4 shrink-0" aria-hidden="true" />
					{m.kod_backlink({ title: pick(source.title) })}
				</a>
			</p>
		{/if}
	</section>
	<section class="min-w-0 bg-base-200 px-3 py-6 sm:px-6">
		{@render children()}
	</section>
</div>
{#if below}
	<section class="border-t-[1.5px] border-base-content px-5 py-8 sm:px-8">
		{@render below()}
	</section>
{/if}

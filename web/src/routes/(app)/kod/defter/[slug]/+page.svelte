<script lang="ts">
	// Bir defter: açıklama, kod, kayıtlı çıktı ve şekiller sırasıyla (data/notebooks.json).
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Info from '@lucide/svelte/icons/info';
	import Languages from '@lucide/svelte/icons/languages';
	import { page } from '$app/state';
	import CodeNotFound from '#lib/components/CodeNotFound.svelte';
	import ExplorerPage from '#lib/components/ExplorerPage.svelte';
	import NotebookCell from '#lib/components/NotebookCell.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { notebookIndex } from '#lib/code/index.js';
	import { notebooks } from '#lib/code/notebooks.js';
	import { reveal } from '#lib/code/reveal.js';
	import { pick, plainTitle, type MarkdownCell } from '#lib/code/types.js';
	import { href } from '#lib/nav.js';
	import { m } from '#lib/paraglide/messages.js';
	import { baseLocale, getLocale } from '#lib/paraglide/runtime.js';

	const translated = getLocale() !== baseLocale;

	const at = $derived(notebooks.findIndex((n) => n.slug === page.params.slug));
	const nb = $derived(notebooks[at]);
	const entry = $derived(notebookIndex.find((n) => n.slug === page.params.slug));
	const prev = $derived(at > 0 ? notebooks[at - 1] : undefined);
	const next = $derived(at >= 0 ? notebooks[at + 1] : undefined);
	const title = $derived(nb ? plainTitle(pick(nb.title)) : '');
	const sections = $derived(
		(nb?.cells ?? []).filter(
			(c): c is MarkdownCell & { heading: NonNullable<MarkdownCell['heading']> } =>
				c.type === 'md' && c.heading?.level === 2
		)
	);
</script>

{#if nb && entry}
	<Seo {title} description={m.kod_notebook_description({ title })} />

	<ExplorerPage
		figure={String(at + 1)}
		{title}
		lede={m.kod_notebook_lede({
			section: nb.brief,
			cells: entry.code_cells,
			figures: entry.figures
		})}
	>
		{#snippet before()}
			<nav class="breadcrumbs p-0 text-sm" aria-label={m.kod_breadcrumb_label()}>
				<ul>
					<li><a href={href('/kod')}>{m.kod_title()}</a></li>
					<li><span aria-current="page">{title}</span></li>
				</ul>
			</nav>
		{/snippet}

		{#snippet rail()}
			<p class="font-mono text-sm break-all text-base-content/80">{nb.file}</p>
			<div class="flex flex-col gap-6 lg:sticky lg:top-6">
				<nav class="flex flex-col gap-1" aria-labelledby="bolumler">
					<h2 id="bolumler" class="font-display text-xl font-semibold">
						{m.kod_sections_heading()}
					</h2>
					<ul class="menu w-full p-0 text-base">
						{#each sections as cell (cell.id)}
							<li>
								<button onclick={() => reveal(`hucre-${cell.id}`)}>{pick(cell.heading)}</button>
							</li>
						{/each}
					</ul>
				</nav>
				<div role="note" class="alert alert-vertical sm:alert-horizontal">
					<Info class="size-5 shrink-0" aria-hidden="true" />
					<span>{m.kod_readonly_note()}</span>
				</div>
				{#if translated}
					<div role="note" class="alert alert-vertical sm:alert-horizontal">
						<Languages class="size-5 shrink-0" aria-hidden="true" />
						<span>{m.kod_language_note()}</span>
					</div>
				{/if}
			</div>
		{/snippet}

		<article class="flex max-w-5xl flex-col gap-5 px-1 sm:px-2">
			{#each nb.cells as cell (cell.id)}
				<NotebookCell {cell} />
			{/each}
		</article>

		{#snippet below()}
			<nav class="flex flex-wrap justify-between gap-3" aria-label={m.kod_pager_label()}>
				{#if prev}
					<a href={href(`/kod/defter/${prev.slug}`)} class="btn h-auto min-h-12 justify-start py-2">
						<ArrowLeft class="size-5 shrink-0" aria-hidden="true" />
						<span class="flex flex-col items-start text-left">
							<span class="text-sm font-normal text-base-content/80">{m.kod_prev()}</span>
							<span>{plainTitle(pick(prev.title))}</span>
						</span>
					</a>
				{:else}
					<span></span>
				{/if}
				{#if next}
					<a href={href(`/kod/defter/${next.slug}`)} class="btn h-auto min-h-12 justify-end py-2">
						<span class="flex flex-col items-end text-right">
							<span class="text-sm font-normal text-base-content/80">{m.kod_next()}</span>
							<span>{plainTitle(pick(next.title))}</span>
						</span>
						<ArrowRight class="size-5 shrink-0" aria-hidden="true" />
					</a>
				{/if}
			</nav>
		{/snippet}
	</ExplorerPage>
{:else}
	<CodeNotFound />
{/if}

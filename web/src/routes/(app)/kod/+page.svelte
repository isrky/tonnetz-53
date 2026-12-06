<script lang="ts">
	// Kod dizini: defterler ve kaynak dosyaları. Bütün sayılar data/code-index.json'dan gelir.
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Info from '@lucide/svelte/icons/info';
	import Languages from '@lucide/svelte/icons/languages';
	import ExplorerPage from '#lib/components/ExplorerPage.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { fileIndex, notebookIndex } from '#lib/code/index.js';
	import { pick, plainTitle, type FileGroup } from '#lib/code/types.js';
	import { href, pages } from '#lib/nav.js';
	import { m } from '#lib/paraglide/messages.js';
	import { baseLocale, getLocale } from '#lib/paraglide/runtime.js';

	const page = pages.find((p) => p.id === '/kod')!;
	const translated = getLocale() !== baseLocale;

	const path = [
		{ label: () => m.kod_path_package(), text: () => m.kod_path_package_text() },
		{ label: () => m.kod_path_tests(), text: () => m.kod_path_tests_text() },
		{ label: () => m.kod_path_notebooks(), text: () => m.kod_path_notebooks_text() },
		{ label: () => m.kod_path_site(), text: () => m.kod_path_site_text() }
	];
	const groupLabel: Record<FileGroup, () => string> = {
		package: () => m.kod_group_package(),
		script: () => m.kod_group_script(),
		test: () => m.kod_group_test()
	};
	const fileName = (p: string) => p.split('/').pop()!;
</script>

<Seo title={m.kod_title()} description={m.kod_description()} />

<ExplorerPage
	figure={page.figure}
	title={m.kod_title()}
	lede={m.kod_lede({ notebooks: notebookIndex.length, files: fileIndex.length })}
>
	{#snippet rail()}
		<section class="flex flex-col gap-3">
			<h2 class="font-display text-xl font-semibold">{m.kod_path_heading()}</h2>
			<ol class="steps steps-vertical">
				{#each path as step (step.label())}
					<li class="step step-neutral">
						<div class="flex flex-col py-2 text-left">
							<span class="font-semibold">{step.label()}</span>
							<span class="text-sm text-base-content/80">{step.text()}</span>
						</div>
					</li>
				{/each}
			</ol>
		</section>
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
	{/snippet}

	<section class="flex flex-col gap-2">
		<h2 class="px-2 font-display text-2xl font-semibold">{m.kod_notebooks_heading()}</h2>
		<ol class="list">
			{#each notebookIndex as nb, i (nb.slug)}
				<li class="list-row items-center rounded-none px-2">
					<span
						class="w-14 font-display text-5xl leading-none font-bold tabular-nums sm:w-20 sm:text-6xl"
						aria-hidden="true"
					>
						{i + 1}
					</span>
					<div class="flex flex-col gap-1">
						<a
							href={href(`/kod/defter/${nb.slug}`)}
							class="link font-display text-xl font-semibold link-hover"
						>
							{plainTitle(pick(nb.title))}
						</a>
						<span class="flex flex-wrap items-center gap-x-3 gap-y-1 text-base-content/80">
							<span class="badge badge-sm">{m.kod_brief({ section: nb.brief })}</span>
							<span class="tabular-nums">
								{m.kod_notebook_meta({ cells: nb.code_cells, figures: nb.figures })}
							</span>
						</span>
					</div>
					<a
						href={href(`/kod/defter/${nb.slug}`)}
						class="btn btn-square btn-ghost"
						aria-label={m.kod_open({ title: plainTitle(pick(nb.title)) })}
					>
						<ArrowRight class="size-5" aria-hidden="true" />
					</a>
				</li>
			{/each}
		</ol>
	</section>

	{#snippet below()}
		<h2 class="pb-4 font-display text-2xl font-semibold">{m.kod_sources_heading()}</h2>
		<div class="max-w-full overflow-x-auto">
			<table class="table max-w-6xl text-base">
				<thead>
					<tr class="text-base text-base-content">
						<th scope="col">{m.kod_col_file()}</th>
						<th scope="col">{m.kod_col_purpose()}</th>
						<th scope="col" class="text-right">{m.kod_col_definitions()}</th>
						<th scope="col" class="text-right">{m.kod_col_lines()}</th>
					</tr>
				</thead>
				<tbody>
					{#each fileIndex as file (file.slug)}
						<tr>
							<th scope="row" class="align-top">
								<span class="flex flex-col items-start gap-1">
									<a href={href(`/kod/kaynak/${file.slug}`)} class="link font-mono font-semibold">
										{fileName(file.path)}
									</a>
									<span class="badge badge-sm font-normal">{groupLabel[file.group]()}</span>
								</span>
							</th>
							<td class="min-w-64 align-top leading-relaxed">{pick(file.summary)}</td>
							<td class="text-right align-top tabular-nums">{file.definitions}</td>
							<td class="text-right align-top tabular-nums">{file.lines}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/snippet}
</ExplorerPage>

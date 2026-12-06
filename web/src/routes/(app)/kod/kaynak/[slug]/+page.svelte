<script lang="ts">
	// Bir Python dosyası: tanım listesi ve her tanımın açıklamasıyla birlikte kaynağı (data/source.json).
	import CornerDownRight from '@lucide/svelte/icons/corner-down-right';
	import Languages from '@lucide/svelte/icons/languages';
	import { tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import CodeBlock from '#lib/components/CodeBlock.svelte';
	import CodeNotFound from '#lib/components/CodeNotFound.svelte';
	import ExplorerPage from '#lib/components/ExplorerPage.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { fileIndex } from '#lib/code/index.js';
	import { reveal } from '#lib/code/reveal.js';
	import { sources } from '#lib/code/source.js';
	import { pick, type SourceSymbol, type SymbolKind } from '#lib/code/types.js';
	import { href } from '#lib/nav.js';
	import { m } from '#lib/paraglide/messages.js';
	import { baseLocale, getLocale } from '#lib/paraglide/runtime.js';

	const translated = getLocale() !== baseLocale;
	const kindLabel: Record<SymbolKind, () => string> = {
		function: () => m.kod_kind_function(),
		class: () => m.kod_kind_class(),
		method: () => m.kod_kind_method(),
		property: () => m.kod_kind_property(),
		constant: () => m.kod_kind_constant()
	};
	const fileName = (p: string) => p.split('/').pop()!;

	const file = $derived(sources.find((f) => f.slug === page.params.slug));
	const entry = $derived(fileIndex.find((f) => f.slug === page.params.slug));
	const title = $derived(file ? fileName(file.path) : '');
	const byId = $derived(new Map((file?.symbols ?? []).map((s) => [s.id, s])));
	/** Üst düzey tanımlar ve (sınıflar için) üyeleri. */
	const tree = $derived(
		(file?.symbols ?? [])
			.filter((s) => !s.id.includes('.'))
			.map((s) => ({
				symbol: s,
				members: (file?.symbols ?? []).filter((x) => x.id.startsWith(`${s.id}.`))
			}))
	);

	let selected = $state<string>();

	function go(symbol: SourceSymbol) {
		selected = symbol.id;
		reveal(`tanim-${symbol.id}`);
	}

	// Defterlerdeki bağlantılar "?s=tanım" ile gelir. Gezinme bitince o tanım işaretlenir ve gösterilir.
	// Çevrim dışı yapıda sorgu, adresin # bölümünün içindedir ("#/kod/kaynak/plr?s=cycle").
	afterNavigate(({ to }) => {
		if (!to) return;
		const query = __OFFLINE__ ? (to.url.hash.split('?')[1] ?? '') : to.url.search;
		const wanted = new URLSearchParams(query).get('s');
		const target = sources
			.find((f) => f.slug === to.params?.slug)
			?.symbols.find((x) => x.id === wanted);
		selected = target?.id;
		if (target) void tick().then(() => reveal(`tanim-${target.id}`));
	});
</script>

{#if file && entry}
	<Seo {title} description={m.kod_source_description({ path: file.path })} />

	<ExplorerPage
		figure={String(entry.definitions)}
		{title}
		lede={m.kod_source_lede({
			path: file.path,
			lines: entry.lines,
			definitions: entry.definitions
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
			<!-- Tanım ve dosya listeleri dar ekranda gizlenir. Kod aynı sırayla aşağıdadır, dosyalara konum satırından dönülür. -->
			<!-- İçerik depodaki docstring'lerden gelir ve dışa aktarımda kaçışlanır. -->
			<!-- eslint-disable-next-line svelte/no-at-html-tags -->
			<div class="prose text-base-content">{@html pick(file.doc)}</div>
			{#if translated}
				<div role="note" class="alert alert-vertical sm:alert-horizontal">
					<Languages class="size-5 shrink-0" aria-hidden="true" />
					<span>{m.kod_language_note()}</span>
				</div>
			{/if}
			<nav class="hidden flex-col gap-1 lg:flex" aria-labelledby="tanimlar">
				<h2 id="tanimlar" class="font-display text-xl font-semibold">
					{m.kod_definitions_heading()}
				</h2>
				<ul class="menu w-full p-0 font-mono">
					{#each tree as node (node.symbol.id)}
						<li>
							<button
								class={selected === node.symbol.id ? 'menu-active' : ''}
								aria-current={selected === node.symbol.id ? 'true' : undefined}
								onclick={() => go(node.symbol)}
							>
								{node.symbol.name}
							</button>
							{#if node.members.length}
								<ul>
									{#each node.members as member (member.id)}
										<li>
											<button
												class={selected === member.id ? 'menu-active' : ''}
												aria-current={selected === member.id ? 'true' : undefined}
												onclick={() => go(member)}
											>
												{member.name}
											</button>
										</li>
									{/each}
								</ul>
							{/if}
						</li>
					{/each}
				</ul>
			</nav>
			<nav class="hidden flex-col gap-1 lg:flex" aria-labelledby="dosyalar">
				<h2 id="dosyalar" class="font-display text-xl font-semibold">{m.kod_files_heading()}</h2>
				<ul class="menu w-full p-0 font-mono">
					{#each fileIndex as other (other.slug)}
						<li>
							<a
								href={href(`/kod/kaynak/${other.slug}`)}
								class={other.slug === file.slug ? 'menu-active' : ''}
								aria-current={other.slug === file.slug ? 'page' : undefined}
							>
								{fileName(other.path)}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		{/snippet}

		<div class="flex max-w-5xl flex-col gap-8 px-1 sm:px-2">
			{#each file.segments as segment (segment.start)}
				{@const symbol = segment.symbol ? byId.get(segment.symbol) : undefined}
				<section id="tanim-{segment.symbol ?? 'bas'}" class="flex scroll-mt-6 flex-col gap-2">
					{#if symbol}
						<header
							class={[
								'flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2',
								selected === symbol.id ? 'bg-accent text-accent-content' : ''
							]}
						>
							{#if selected === symbol.id}
								<CornerDownRight class="size-5 shrink-0" aria-hidden="true" />
								<span class="sr-only">{m.kod_selected()}</span>
							{/if}
							<h2 tabindex="-1" class="font-mono text-lg font-semibold break-all outline-none">
								{symbol.id}
							</h2>
							<span class="badge badge-sm">{kindLabel[symbol.kind]()}</span>
						</header>
						{#if symbol.doc}
							<!-- eslint-disable-next-line svelte/no-at-html-tags -->
							<div class="prose max-w-prose px-3 text-base-content">{@html pick(symbol.doc)}</div>
						{/if}
					{:else}
						<h2 class="px-3 font-display text-lg font-semibold">{m.kod_preamble()}</h2>
					{/if}
					<CodeBlock
						lines={file.lines.slice(segment.start - 1, segment.end)}
						start={segment.start}
						label={m.kod_segment_code_label({ name: symbol?.id ?? title })}
					/>
				</section>
			{/each}
		</div>
	</ExplorerPage>
{:else}
	<CodeNotFound />
{/if}

<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Presentation from '@lucide/svelte/icons/presentation';
	import { m } from '#lib/paraglide/messages.js';
	import ExportButtons from '#lib/components/ExportButtons.svelte';
	import Lattice, { type Mark } from '#lib/components/Lattice.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { aeu, cycles, diameter, makams, tonnetz } from '#lib/data.js';
	import { fileIndex, notebookIndex } from '#lib/code/index.js';
	import { href, pages } from '#lib/nav.js';
	import { chordKey, Tonnetz, type Chord } from '#lib/tonnetz/index.js';

	const d = tonnetz['53'];
	const t = new Tonnetz(d.N, d.a, d.b);
	const chainPitches = new Set(aeu.example_pitches);
	const chainChords = new Set(aeu.example_chords.map((c) => chordKey(c as Chord)));

	const nodeMark = (p: number): Mark => (chainPitches.has(p) ? 'on' : 'faint');
	const chordMark = (c: Chord): Mark => (chainChords.has(chordKey(c)) ? 'on' : 'off');

	const descriptions: Record<(typeof pages)[number]['id'], () => string> = {
		'/tonnetz': () =>
			m.home_page_tonnetz({ nodes: d.nodes, edges: d.edges, triangles: d.triangles }),
		'/torus': () => m.home_page_torus({ euler: d.euler }),
		'/aeu': () => m.home_page_aeu({ total: aeu.total }),
		'/cevrimler': () =>
			m.home_page_cevrimler({ long: cycles['53'].PL.length, short: cycles['12'].PL.length }),
		'/cap': () => m.home_page_cap({ diameter: diameter['53'].diameter }),
		'/makamlar': () => m.home_page_makamlar({ count: Object.keys(makams.makams).length }),
		'/kod': () => m.home_page_kod({ notebooks: notebookIndex.length, files: fileIndex.length })
	};

	let svg = $state<SVGSVGElement>();
</script>

<Seo title={m.home_title()} bare />

<div class="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
	<section
		class="flex flex-col justify-between gap-10 border-base-content px-5 py-10 sm:px-8 lg:border-r-[1.5px] xl:py-16"
	>
		<div class="flex flex-col gap-6">
			<h1
				class="font-display text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl 2xl:text-6xl"
			>
				{m.home_question()}
			</h1>
			<p class="max-w-prose text-lg leading-relaxed text-base-content/80 xl:text-xl">
				{m.home_lede()}
			</p>
		</div>
		<div class="flex flex-wrap gap-3">
			<a href={href('/tonnetz')} class="btn btn-lg btn-primary">
				{m.home_cta()}
				<ArrowRight class="size-5" aria-hidden="true" />
			</a>
			<a href={href('/sunum')} class="btn btn-lg">
				<Presentation class="size-5" aria-hidden="true" />
				{m.nav_sunum()}
			</a>
		</div>
	</section>

	<figure class="flex min-w-0 flex-col gap-4 bg-base-200 px-3 py-6 sm:px-6">
		<Lattice {t} cols={11} rows={8} {nodeMark} {chordMark} bind:svg />
		<figcaption class="flex flex-col gap-3 px-2">
			<p class="max-w-prose leading-relaxed">{m.home_figure_caption({ total: aeu.total })}</p>
			<p class="flex max-w-prose items-start gap-2 text-sm text-base-content/80">
				<span class="mt-0.5 badge shrink-0 badge-sm badge-warning">{m.assumption_badge()}</span>
				{m.home_assumption()}
			</p>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<Legend />
				<ExportButtons {svg} name="tonnetz-53-aeu" />
			</div>
		</figcaption>
	</figure>
</div>

<section class="border-t-[1.5px] border-base-content">
	<h2 class="px-5 pt-8 pb-2 font-display text-2xl font-semibold sm:px-8">
		{m.home_pages_heading()}
	</h2>
	<ul class="list">
		{#each pages as p (p.id)}
			<li class="list-row items-center rounded-none px-5 sm:px-8">
				<span
					class="w-24 font-display text-5xl leading-none font-bold text-primary tabular-nums sm:w-32 sm:text-6xl"
					aria-hidden="true"
				>
					{p.figure}
				</span>
				<div class="flex flex-col gap-1">
					<span class="font-display text-xl font-semibold">{p.label()}</span>
					<span class="text-base-content/80">{descriptions[p.id]()}</span>
				</div>
				<a
					href={href(p.id)}
					class="btn btn-square btn-ghost"
					aria-label={m.home_open({ page: p.label() })}
				>
					<ArrowRight class="size-5" aria-hidden="true" />
				</a>
			</li>
		{/each}
	</ul>
</section>

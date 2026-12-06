<script lang="ts">
	// AEU sayfası: n ardışık beşlilik zincir ve içinde kalan akorlar (brif 3.4, 4.1).
	// Canlı sayım TypeScript çekirdeğinden gelir ve data/chain.json ile karşılaştırılır.
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import Info from '@lucide/svelte/icons/info';
	import Minus from '@lucide/svelte/icons/minus';
	import MoveHorizontal from '@lucide/svelte/icons/move-horizontal';
	import Plus from '@lucide/svelte/icons/plus';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { m } from '#lib/paraglide/messages.js';
	import ExplorerPage from '#lib/components/ExplorerPage.svelte';
	import ExportButtons from '#lib/components/ExportButtons.svelte';
	import Lattice, { type Mark } from '#lib/components/Lattice.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { aeu, chain, makams, tonnetz, type TetKey } from '#lib/data.js';
	import { pages } from '#lib/nav.js';
	import { chordKey, Tonnetz, type Chord, type Kind } from '#lib/tonnetz/index.js';
	import ChainStrip, { type StripExample } from './ChainStrip.svelte';

	const key = String(aeu.N) as TetKey;
	const d = tonnetz[key];
	const data = chain[key];
	const t = new Tonnetz(d.N, d.a, d.b);
	const N = t.N;
	const span = data.span;
	const [lo, hi] = data.formula_range;
	const width = span + 1;
	const figure = pages.find((p) => p.id === '/aeu')!.figure;
	const mod = (x: number) => ((x % N) + N) % N;

	let n = $state(aeu.length);
	/** AEU zincirinin başlangıcı (çargâhın altında, negatif) kaydırıcı aralığına taşınır. */
	const presetK0 = mod(aeu.k0);
	let k0 = $state(presetK0);
	const isPreset = $derived(n === aeu.length && k0 === presetK0);

	const pitches = $derived(new Set(t.chain(n, k0)));
	const chords = $derived(t.chordsWithin(pitches));
	const major = $derived(chords.filter((c) => c.kind === 'M').length);
	const minor = $derived(chords.length - major);
	const total = $derived(chords.length);
	const inside = $derived(new Set(chords.map(chordKey)));

	const row = $derived(data.table.find((r) => r.n === n));
	const formula = $derived(2 * (n - span));
	const regime = $derived(n < lo ? 'below' : n > hi ? 'above' : 'holds');
	const dataMatches = $derived(
		!!row && row.major === major && row.minor === minor && row.total === total
	);
	const ruleMatches = $derived(
		regime === 'below' ? total === 0 : regime === 'holds' ? total === formula : total > formula
	);

	/** Zincir konumu `start` olan ve `width` ardışık konuma yayılan akor. */
	function chordAt(kind: Kind, start: number): Chord | undefined {
		return t.chords.find((c) => {
			if (c.kind !== kind) return false;
			const offsets = t.pitches(c).map((p) => mod(t.chainIndex(p) - start));
			return Math.max(...offsets) === span;
		});
	}

	// Majör örnek zincirin başında, minör örnek zincirin sonunda durur.
	// Zincir bir akora yetmeyecek kadar kısaysa ikisi de başlangıçtan taşar.
	const examples = $derived.by(() => {
		const starts: [Kind, number][] = [
			['M', mod(k0)],
			['m', mod(n > span ? k0 + n - width : k0)]
		];
		return starts.flatMap(([kind, start]) => {
			const chord = chordAt(kind, start);
			if (!chord) return [];
			const strip: StripExample = {
				kind,
				reach: Array.from({ length: width }, (_, i) => mod(start + i)),
				cells: t.pitches(chord).map((p) => t.chainIndex(p))
			};
			return [{ chord, strip }];
		});
	});
	const exampleKeys = $derived(new Set(examples.map((e) => chordKey(e.chord))));
	const exampleOf = (kind: Kind) => examples.find((e) => e.chord.kind === kind)?.chord;

	const nodeMark = (p: number): Mark => (pitches.has(p) ? 'on' : 'faint');
	const chordMark = (c: Chord): Mark => {
		const id = chordKey(c);
		if (!inside.has(id)) return 'off';
		return exampleKeys.has(id) ? 'focus' : 'on';
	};
	const selected = (position: number) => mod(position - k0) < n;

	function relation(r: { n: number }): string {
		if (r.n < lo) return m.aeu_row_below({ lo });
		if (r.n > hi) return m.aeu_row_above({ span });
		return m.aeu_row_holds({ span });
	}

	const columns = 3;
	const perColumn = Math.ceil(data.table.length / columns);
	const tableParts = Array.from({ length: columns }, (_, i) =>
		data.table.slice(i * perColumn, (i + 1) * perColumn)
	);

	// Tanıdık örnek: en küçük bölünmede aynı sayım. Majör dizi, perde sayısı kadar ardışık beşlidir.
	const exKey = Object.keys(tonnetz)[0] as TetKey;
	const ex = chain[exKey];
	const [exLo, exHi] = ex.formula_range;
	const exRows = ex.table.filter((r) => r.n >= exLo && r.n <= exHi);
	const scaleSize = Object.values(makams.makams)[0].pitches.length;
	const exScale = ex.table.find((r) => r.n === scaleSize)!;

	function reset() {
		n = aeu.length;
		k0 = presetK0;
	}

	// Şerit, hücreler okunur kalacak biçimde satırlara bölünür.
	const MIN_CELL = 22; // en küçük hücre genişliği (px)
	let stripWidth = $state(0);
	const stripRows = $derived.by(() => {
		if (!stripWidth) return 1;
		let rows = 1;
		while (rows < N && Math.ceil(N / rows) * MIN_CELL > stripWidth) rows++;
		return rows;
	});

	let latticeSvg = $state<SVGSVGElement>();
	let stripSvg = $state<SVGSVGElement>();
</script>

<Seo
	title={m.aeu_title()}
	description={m.aeu_description({ length: aeu.length, total: aeu.total })}
/>

{#snippet slider(
	id: string,
	label: string,
	min: number,
	max: number,
	value: number,
	set: (v: number) => void
)}
	<div class="flex flex-col gap-2">
		<div class="flex items-end justify-between gap-3">
			<label for={id} class="font-display text-lg font-semibold">{label}</label>
			<output for={id} class="font-display text-4xl leading-none font-bold tabular-nums">
				{value}
			</output>
		</div>
		<div class="flex items-center gap-2">
			<button
				class="btn btn-square btn-sm"
				aria-label={m.aeu_decrease({ label })}
				disabled={value <= min}
				onclick={() => set(value - 1)}
			>
				<Minus class="size-4" aria-hidden="true" />
			</button>
			<input
				{id}
				type="range"
				aria-label={label}
				{min}
				{max}
				step="1"
				{value}
				oninput={(e) => set(Number(e.currentTarget.value))}
				class="range min-w-0 flex-1"
			/>
			<button
				class="btn btn-square btn-sm"
				aria-label={m.aeu_increase({ label })}
				disabled={value >= max}
				onclick={() => set(value + 1)}
			>
				<Plus class="size-4" aria-hidden="true" />
			</button>
		</div>
		<div
			class="flex justify-between px-10 text-sm text-base-content/70 tabular-nums"
			aria-hidden="true"
		>
			<span>{min}</span>
			<span>{max}</span>
		</div>
	</div>
{/snippet}

<ExplorerPage
	notebook="02-aeu-ve-t1"
	{figure}
	title={m.aeu_title()}
	lede={m.aeu_lede({ length: aeu.length, total: aeu.total })}
>
	{#snippet rail()}
		<div role="group" aria-label={m.aeu_controls()} class="flex flex-col gap-5">
			{@render slider('aeu-length', m.aeu_length_label(), 0, N, n, (v) => (n = v))}
			{@render slider('aeu-start', m.aeu_start_label(), 0, N - 1, k0, (v) => (k0 = v))}
			<button class="btn self-start" aria-pressed={isPreset} disabled={isPreset} onclick={reset}>
				<RotateCcw class="size-4" aria-hidden="true" />
				{m.aeu_preset({ length: aeu.length })}
			</button>
		</div>

		<section class="flex flex-col gap-3 border-t-[1.5px] border-base-content pt-5">
			<h2 class="font-display text-lg font-semibold">{m.aeu_count_heading()}</h2>
			<dl class="grid grid-cols-3 gap-3">
				<div class="flex flex-col">
					<dt class="text-sm text-base-content/80">{m.aeu_count_major()}</dt>
					<dd class="font-display text-5xl leading-none font-bold tabular-nums">{major}</dd>
				</div>
				<div class="flex flex-col">
					<dt class="text-sm text-base-content/80">{m.aeu_count_minor()}</dt>
					<dd class="font-display text-5xl leading-none font-bold tabular-nums">{minor}</dd>
				</div>
				<div class="flex flex-col">
					<dt class="text-sm text-base-content/80">{m.aeu_count_total()}</dt>
					<dd class="font-display text-5xl leading-none font-bold text-primary tabular-nums">
						{total}
					</dd>
				</div>
			</dl>

			<div class="flex flex-col gap-1">
				<p class="flex flex-wrap items-baseline gap-x-3 text-base-content/80">
					<span class="font-display text-lg font-semibold text-base-content">
						{m.aeu_formula_heading()}: {m.aeu_formula_general({ span })}
					</span>
					<span class="text-sm tabular-nums">{m.aeu_formula_range({ lo, hi })}</span>
				</p>
				{#if regime === 'holds'}
					<p class="font-display text-2xl font-semibold tabular-nums">
						{m.aeu_formula_holds({ n, span, value: formula })}
					</p>
				{:else if regime === 'above'}
					<p class="font-display text-2xl font-semibold tabular-nums">
						{m.aeu_formula_above({ n, span, value: formula, count: total })}
					</p>
				{/if}
			</div>

			<div
				role="status"
				class="flex items-start gap-3 border-[1.5px] border-base-content bg-base-200 p-3"
			>
				{#if regime === 'holds'}
					<CircleCheck class="mt-0.5 size-6 shrink-0" aria-hidden="true" />
					<p>
						<strong class="font-display font-semibold">{m.aeu_state_holds_title()}.</strong>
						{m.aeu_state_holds({ count: total })}
					</p>
				{:else if regime === 'below'}
					<Info class="mt-0.5 size-6 shrink-0" aria-hidden="true" />
					<p>
						<strong class="font-display font-semibold">{m.aeu_state_below_title()}.</strong>
						{m.aeu_state_below({ lo, width, count: total })}
					</p>
				{:else}
					<TriangleAlert class="mt-0.5 size-6 shrink-0" aria-hidden="true" />
					<p>
						<strong class="font-display font-semibold">{m.aeu_state_above_title()}.</strong>
						{m.aeu_state_above({ hi, count: total, value: formula })}
					</p>
				{/if}
			</div>

			{#if !dataMatches}
				<div role="alert" class="alert alert-warning">
					<TriangleAlert class="size-5" aria-hidden="true" />
					<span>{m.aeu_mismatch_data({ live: total, data: row?.total ?? '?' })}</span>
				</div>
			{/if}
			{#if !ruleMatches}
				<div role="alert" class="alert alert-warning">
					<TriangleAlert class="size-5" aria-hidden="true" />
					<span>{m.aeu_mismatch_rule({ live: total })}</span>
				</div>
			{/if}

			{#if row?.k0_independent}
				<p class="flex items-start gap-2 text-base-content/80">
					<MoveHorizontal class="mt-1 size-5 shrink-0" aria-hidden="true" />
					{m.aeu_k0_note()}
				</p>
			{/if}
		</section>

		{#if aeu.status === 'varsayım'}
			<p class="flex items-start gap-2 text-sm text-base-content/80">
				<span class="mt-0.5 badge shrink-0 badge-sm badge-warning">{m.assumption_badge()}</span>
				{m.aeu_assumption({ length: aeu.length, below: -aeu.k0 })}
			</p>
		{/if}
	{/snippet}

	<div class="flex flex-col gap-6">
		<figure class="flex flex-col gap-3">
			<Lattice {t} {nodeMark} {chordMark} domain bind:svg={latticeSvg} class="max-h-[62vh]" />
			<figcaption class="flex flex-col gap-3 px-2">
				<p class="max-w-prose leading-relaxed">
					{m.aeu_lattice_caption({ n, count: total })}
					{m.aeu_lattice_torus({ total: N })}
				</p>
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div class="flex flex-col gap-2">
						<Legend />
						<ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
							<li class="flex items-center gap-2">
								<svg viewBox="0 0 24 24" class="size-5 shrink-0" aria-hidden="true">
									<circle
										cx="12"
										cy="12"
										r="10"
										class="fill-base-content stroke-base-content stroke-1"
									/>
								</svg>
								{m.aeu_legend_in()}
							</li>
							<li class="flex items-center gap-2">
								<svg viewBox="0 0 24 24" class="size-5 shrink-0" aria-hidden="true">
									<circle
										cx="12"
										cy="12"
										r="10"
										class="fill-base-100 stroke-base-content/25 stroke-1"
									/>
								</svg>
								{m.aeu_legend_out()}
							</li>
							<li class="flex items-center gap-2">
								<svg viewBox="0 0 24 22" class="h-5 w-6 shrink-0" aria-hidden="true">
									<polygon
										points="12,2 22,20 2,20"
										class="fill-primary stroke-base-content stroke-[3]"
									/>
								</svg>
								{m.aeu_legend_example()}
							</li>
							<li class="flex items-center gap-2">
								<svg viewBox="0 0 28 20" class="h-5 w-7 shrink-0" aria-hidden="true">
									<polygon
										points="7,2 26,2 21,18 2,18"
										class="fill-none stroke-base-content stroke-2 [stroke-dasharray:5_3]"
									/>
								</svg>
								{m.aeu_legend_domain()}
							</li>
						</ul>
					</div>
					<ExportButtons svg={latticeSvg} name="tonnetz-{N}-zincir-n{n}-k{k0}" />
				</div>
			</figcaption>
		</figure>

		<figure class="flex flex-col gap-3 border-t-[1.5px] border-base-content pt-5">
			<h2 class="px-2 font-display text-xl font-semibold">{m.aeu_strip_heading()}</h2>
			<div class="min-w-0" bind:clientWidth={stripWidth}>
				<ChainStrip
					order={data.chain_order}
					{selected}
					examples={examples.map((e) => e.strip)}
					label={m.aeu_strip_label({ total: N, n })}
					rows={stripRows}
					bind:svg={stripSvg}
				/>
			</div>
			<figcaption class="flex flex-col gap-3 px-2">
				<p class="max-w-prose leading-relaxed">{m.aeu_strip_caption({ n, width })}</p>
				<div class="flex flex-wrap items-center justify-between gap-3">
					<ul class="flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums">
						{#if exampleOf('M')}
							<li>{m.aeu_strip_major({ root: exampleOf('M')!.root })}</li>
						{/if}
						{#if exampleOf('m')}
							<li>{m.aeu_strip_minor({ root: exampleOf('m')!.root })}</li>
						{/if}
					</ul>
					<ExportButtons svg={stripSvg} name="tonnetz-{N}-besli-seridi-n{n}-k{k0}" />
				</div>
			</figcaption>
		</figure>
	</div>

	{#snippet below()}
		<div class="flex flex-col gap-4">
			<h2 class="font-display text-2xl font-semibold">{m.aeu_table_heading()}</h2>
			<p class="max-w-prose text-base-content/80">{m.aeu_table_note()}</p>
			<div class="grid gap-x-10 gap-y-6 lg:grid-cols-3">
				{#each tableParts as part (part[0].n)}
					<div class="max-w-full min-w-0 overflow-x-auto">
						<table class="table table-sm tabular-nums">
							<thead>
								<tr>
									<td></td>
									<th scope="col" class="text-right">{m.aeu_col_n()}</th>
									<th scope="col" class="text-right">{m.aeu_count_major()}</th>
									<th scope="col" class="text-right">{m.aeu_count_minor()}</th>
									<th scope="col" class="text-right">{m.aeu_count_total()}</th>
									<th scope="col">{m.aeu_col_relation()}</th>
								</tr>
							</thead>
							<tbody>
								{#each part as r (r.n)}
									{@const current = r.n === n}
									{@const outside = r.n < lo || r.n > hi}
									<tr
										aria-current={current ? 'true' : undefined}
										class={[
											current && 'bg-accent font-bold text-accent-content',
											!current && outside && 'bg-base-200 italic'
										]}
									>
										<td class="w-6 px-1">
											{#if current}
												<ChevronRight class="size-4" aria-hidden="true" />
												<span class="sr-only">{m.aeu_row_current()}</span>
											{/if}
										</td>
										<th scope="row" class="text-right">{r.n}</th>
										<td class="text-right">{r.major}</td>
										<td class="text-right">{r.minor}</td>
										<td class="text-right">{r.total}</td>
										<td class="whitespace-nowrap">{relation(r)}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/each}
			</div>

			<section class="flex flex-col gap-3 border-t-[1.5px] border-base-content pt-5">
				<h2 class="font-display text-2xl font-semibold">
					{m.aeu_example_heading({ N: tonnetz[exKey].N })}
				</h2>
				<p class="max-w-prose leading-relaxed">
					{m.aeu_example_text({
						N: tonnetz[exKey].N,
						width: ex.span + 1,
						span: ex.span,
						lo: exLo,
						hi: exHi,
						n: exScale.n,
						major: exScale.major,
						minor: exScale.minor
					})}
				</p>
				<div class="max-w-full overflow-x-auto">
					<table class="table w-auto table-sm tabular-nums">
						<caption class="sr-only">
							{m.aeu_example_caption({ N: tonnetz[exKey].N })}
						</caption>
						<thead>
							<tr>
								<th scope="col" class="text-right">{m.aeu_col_n()}</th>
								<th scope="col" class="text-right">{m.aeu_count_major()}</th>
								<th scope="col" class="text-right">{m.aeu_count_minor()}</th>
								<th scope="col" class="text-right">{m.aeu_count_total()}</th>
								<th scope="col">{m.aeu_col_relation()}</th>
							</tr>
						</thead>
						<tbody>
							{#each exRows as r (r.n)}
								<tr class={[r.n === exScale.n && 'bg-base-200 font-bold']}>
									<th scope="row" class="text-right">{r.n}</th>
									<td class="text-right">{r.major}</td>
									<td class="text-right">{r.minor}</td>
									<td class="text-right">{r.total}</td>
									<td class="whitespace-nowrap">{m.aeu_row_holds({ span: ex.span })}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</section>
		</div>
	{/snippet}
</ExplorerPage>

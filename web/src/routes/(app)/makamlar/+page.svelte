<script lang="ts">
	// Makam dizileri: seçilen dizinin ağ üzerindeki şekli, içerdiği akorlar ve beşli zincirindeki yeri.
	// Bütün sayılar data/makams.json dosyasından gelir. Adımlar [VARSAYIM] V2'dir.
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import ListMusic from '@lucide/svelte/icons/list-music';
	import Play from '@lucide/svelte/icons/play';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import { m } from '#lib/paraglide/messages.js';
	import { player } from '#lib/audio.svelte.js';
	import ExplorerPage from '#lib/components/ExplorerPage.svelte';
	import ExportButtons from '#lib/components/ExportButtons.svelte';
	import Lattice, { type Mark } from '#lib/components/Lattice.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { aeu, makams, tonnetz, type MakamKey, type TetKey } from '#lib/data.js';
	import { pages } from '#lib/nav.js';
	import { chordKey, Tonnetz, type Chord } from '#lib/tonnetz/index.js';
	import ChainStrip from './ChainStrip.svelte';

	type Makam = {
		name: string;
		tonic: number;
		tonic_name: string;
		within_aeu: boolean;
		symbols: string[];
		steps: number[];
		pitches: number[];
		chain_indices: number[];
		chain_arc_length: number;
		fits_in_chain_of_24: boolean;
		chords: Chord[];
		major_count: number;
		minor_count: number;
		edges: number[][];
		node_components: number[][];
		chord_components: Chord[][];
	};

	const uid = $props.id();
	const d = tonnetz[String(makams.N) as TetKey];
	const t = new Tonnetz(d.N, d.a, d.b);
	const all = makams.makams as unknown as Record<MakamKey, Makam>;
	const keys = Object.keys(all) as MakamKey[];
	const intervals: Record<string, number> = makams.intervals;
	const classes = makams.shape_classes as MakamKey[][];
	const pitchGroups = makams.same_pitch_sets as MakamKey[][];
	const figure = pages.find((p) => p.id === '/makamlar')!.figure;
	const assumed = makams.status === 'varsayım';
	/** Bütün şeritler aynı ölçekte çizilir: en uzun yay kadar kare. */
	const stripCells = Math.max(...keys.map((k) => all[k].chain_arc_length));

	let key = $state<MakamKey>(keys[0]);
	let active = $state<string | null>(null);
	let svg = $state<SVGSVGElement>();

	const makam = $derived(all[key]);
	const pitchSet = $derived(new Set(makam.pitches));
	const chordSet = $derived(new Set(makam.chords.map(chordKey)));
	const samePitches = $derived(
		(pitchGroups.find((g) => g.includes(key)) ?? []).filter((k) => k !== key)
	);
	const sameShape = $derived((classes.find((c) => c.includes(key)) ?? []).filter((k) => k !== key));

	/** Dizinin bütün kenarları beşli mi? Öyleyse hiçbir üçgen kapanamaz. */
	const fifthsOnly = $derived(
		makam.edges.every(([x, y]) => {
			const diff = (((y - x) % t.N) + t.N) % t.N;
			return diff === t.fifth || diff === t.N - t.fifth;
		})
	);

	// Zincir konumları daireseldir. En büyük boşluktan sonra gelen konum yayın başıdır.
	const arc = $derived.by(() => {
		const sorted = [...makam.chain_indices].sort((p, q) => p - q);
		let start = sorted[0];
		let widest = -1;
		sorted.forEach((k, i) => {
			const previous = sorted[(i + sorted.length - 1) % sorted.length];
			const gap = (((k - previous) % t.N) + t.N) % t.N;
			if (gap > widest) {
				widest = gap;
				start = k;
			}
		});
		const signed = (k: number) => {
			const r = (((k - t.chainIndex(makam.tonic)) % t.N) + t.N) % t.N;
			return r > t.N / 2 ? r - t.N : r;
		};
		const positions = makam.chain_indices
			.map(signed)
			.sort((p, q) => p - q)
			.map((p) => (p < 0 ? `−${-p}` : String(p)))
			.join(', ');
		return { start, positions };
	});

	const nodeMark = (p: number): Mark =>
		p === makam.tonic ? 'focus' : pitchSet.has(p) ? 'on' : 'faint';
	const chordMark = (c: Chord): Mark =>
		chordSet.has(chordKey(c)) ? (active === chordKey(c) ? 'focus' : 'on') : 'off';
	const chordName = (c: Chord) =>
		c.kind === 'M' ? m.chord_major({ root: c.root }) : m.chord_minor({ root: c.root });

	function select(k: MakamKey) {
		key = k;
		active = null;
	}

	function playChord(c: Chord) {
		active = chordSet.has(chordKey(c)) ? chordKey(c) : null;
		player.chord(t, c);
	}

	function playScale() {
		player.sequence(t, [...makam.pitches, makam.tonic + t.N]);
	}

	function playChords() {
		active = null;
		makam.chords.forEach((c, i) => player.chord(t, c, 1.1, i * 1.0));
	}
</script>

<Seo
	title={m.makamlar_seo_title()}
	description={m.makamlar_seo_description({ count: keys.length })}
/>

<ExplorerPage
	notebook="05-makamlar"
	{figure}
	title={m.makamlar_title()}
	lede={m.makamlar_lede({ count: keys.length, size: makam.pitches.length })}
>
	{#snippet rail()}
		<fieldset class="flex flex-col gap-2">
			<legend class="mb-2 font-display text-lg font-semibold">{m.makamlar_select_label()}</legend>
			<div class="flex flex-wrap gap-2">
				{#each keys as k (k)}
					<input
						type="radio"
						name="{uid}-makam"
						class="btn btn-sm"
						aria-label={all[k].name}
						value={k}
						checked={key === k}
						onchange={() => select(k)}
					/>
				{/each}
			</div>
		</fieldset>

		{#if assumed}
			<p class="flex items-start gap-2 text-sm text-base-content/80">
				<span class="mt-0.5 badge shrink-0 badge-sm badge-warning">{m.assumption_badge()}</span>
				{m.makamlar_assumption({
					name: makam.name,
					tonicName: makam.tonic_name,
					tonic: makam.tonic
				})}
			</p>
		{/if}

		<section class="flex flex-col gap-4 border-t-[1.5px] border-base-content pt-5">
			<h2 class="font-display text-4xl leading-none font-semibold">{makam.name}</h2>

			<div class="flex flex-col gap-2">
				<h3 class="font-display text-lg font-semibold">{m.makamlar_steps_heading()}</h3>
				<ol class="grid grid-cols-7 border-[1.5px] border-base-content">
					{#each makam.symbols as symbol, i (i)}
						<li
							class="flex flex-col items-center border-base-content py-1.5 not-first:border-l-[1.5px]"
							aria-label={m.makamlar_step_label({ symbol, commas: intervals[symbol] })}
						>
							<span class="font-display text-2xl leading-none font-bold">{symbol}</span>
							<span class="text-sm text-base-content/80 tabular-nums">{intervals[symbol]}</span>
						</li>
					{/each}
				</ol>
				<p class="text-sm text-base-content/80">
					{m.makamlar_steps_sum({ total: makam.steps.reduce((p, q) => p + q, 0) })}
				</p>
			</div>

			<div class="flex flex-col gap-2">
				<h3 class="font-display text-lg font-semibold">{m.makamlar_pitches_heading()}</h3>
				<ol
					class="flex flex-wrap items-end gap-x-3 gap-y-1 font-display text-2xl font-semibold tabular-nums"
				>
					{#each makam.pitches as p (p)}
						<li class="flex flex-col items-center leading-none">
							{#if p === makam.tonic}
								<span
									class="border-[2.5px] border-base-content bg-accent px-1.5 py-0.5 text-accent-content"
								>
									{p}
								</span>
								<span class="mt-1 font-sans text-xs font-medium">{m.makamlar_tonic()}</span>
							{:else}
								<span class="py-0.5">{p}</span>
								<span class="mt-1 font-sans text-xs" aria-hidden="true">&nbsp;</span>
							{/if}
						</li>
					{/each}
				</ol>
				{#if samePitches.length > 0}
					<p class="text-sm text-base-content/80">
						{m.makamlar_same_pitches({
							name: makam.name,
							others: samePitches.map((k) => all[k].name).join(', '),
							size: makam.pitches.length
						})}
					</p>
				{/if}
			</div>

			<div class="flex flex-wrap gap-2">
				<button class="btn btn-primary" onclick={playScale}>
					<Volume2 class="size-5" aria-hidden="true" />
					{m.makamlar_play_scale()}
				</button>
				{#if makam.chords.length > 0}
					<button class="btn" onclick={playChords}>
						<ListMusic class="size-5" aria-hidden="true" />
						{m.makamlar_play_chords()}
					</button>
				{/if}
			</div>
		</section>

		<section class="flex flex-col gap-2 border-t-[1.5px] border-base-content pt-5">
			<h3
				class="flex flex-wrap items-baseline justify-between gap-x-3 font-display text-lg font-semibold"
			>
				{m.makamlar_chords_heading()}
				<span class="font-sans text-sm font-normal text-base-content/80 tabular-nums">
					{m.makamlar_chords_count({ major: makam.major_count, minor: makam.minor_count })}
				</span>
			</h3>
			{#if makam.chords.length === 0}
				<div class="border-[1.5px] border-dashed border-base-content/60 p-4">
					<p class="font-semibold">{m.makamlar_empty_title()}</p>
					<p class="text-base-content/80">
						{fifthsOnly ? m.makamlar_empty_fifths() : m.makamlar_empty_generic()}
					</p>
				</div>
			{:else}
				<ul class="list">
					{#each makam.chords as c, i (chordKey(c))}
						<li
							class={[
								'list-row items-center rounded-none px-0 py-2',
								active === chordKey(c) && 'font-semibold'
							]}
						>
							<svg viewBox="0 0 24 22" class="h-6 w-7 shrink-0" aria-hidden="true">
								{#if c.kind === 'M'}
									<polygon
										points="12,1 23,21 1,21"
										class="fill-primary stroke-base-content/60 stroke-1"
									/>
								{:else}
									<defs>
										<pattern
											id="{uid}-hatch-{i}"
											width="4"
											height="4"
											patternUnits="userSpaceOnUse"
											patternTransform="rotate(45)"
										>
											<line x1="0" y1="0" x2="0" y2="4" class="stroke-secondary stroke-[3]" />
										</pattern>
									</defs>
									<polygon
										points="1,1 23,1 12,21"
										fill="url(#{uid}-hatch-{i})"
										class="stroke-base-content/60 stroke-1"
									/>
								{/if}
							</svg>
							<div class="flex flex-wrap items-baseline gap-x-3">
								<span class="text-lg">{chordName(c)}</span>
								<span class="text-base-content/80 tabular-nums">{t.pitches(c).join(' · ')}</span>
							</div>
							<button
								class="btn btn-square btn-sm"
								aria-label={m.makamlar_play_chord({ chord: chordName(c) })}
								aria-pressed={active === chordKey(c)}
								onclick={() => playChord(c)}
							>
								<Play class="size-4" aria-hidden="true" />
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section class="flex flex-col gap-2 border-t-[1.5px] border-base-content pt-5">
			<h3 class="font-display text-lg font-semibold">{m.makamlar_facts_heading()}</h3>
			<dl class="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1">
				<dt>{m.makamlar_node_components()}</dt>
				<dd class="font-display text-2xl font-semibold tabular-nums">
					{makam.node_components.length}
				</dd>
				<dt>{m.makamlar_chord_components()}</dt>
				<dd class="font-display text-2xl font-semibold tabular-nums">
					{makam.chord_components.length}
				</dd>
			</dl>
		</section>
	{/snippet}

	<figure class="flex min-w-0 flex-col gap-4">
		<div class="max-w-full overflow-x-auto">
			<Lattice
				{t}
				cols={13}
				rows={8}
				{nodeMark}
				{chordMark}
				onchord={playChord}
				chordInteractive={(c) => chordSet.has(chordKey(c))}
				bind:svg
				class="min-w-[36rem] lg:min-w-0"
			/>
		</div>
		<figcaption class="flex flex-col gap-4 px-2">
			<p class="max-w-prose leading-relaxed">
				{m.makamlar_figure_caption({ name: makam.name })}
			</p>
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="flex flex-col gap-2">
					<ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
						<li class="flex items-center gap-2">
							<svg viewBox="0 0 24 24" class="size-5 shrink-0" aria-hidden="true">
								<circle cx="12" cy="12" r="9" class="fill-accent stroke-base-content stroke-[3]" />
							</svg>
							{m.makamlar_legend_tonic()}
						</li>
						<li class="flex items-center gap-2">
							<svg viewBox="0 0 24 24" class="size-5 shrink-0" aria-hidden="true">
								<circle cx="12" cy="12" r="10" class="fill-base-content" />
							</svg>
							{m.makamlar_legend_scale()}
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
							{m.makamlar_legend_other()}
						</li>
					</ul>
					<Legend />
				</div>
				<ExportButtons {svg} name="makam-{key}" />
			</div>

			<div class="grid gap-8 border-t-[1.5px] border-base-content pt-4 xl:grid-cols-2">
				<section class="flex min-w-0 flex-col gap-2">
					<h2 class="font-display text-2xl font-semibold">{m.makamlar_shape_heading()}</h2>
					<p class="max-w-prose leading-relaxed">{m.makamlar_shape_explain()}</p>
					{#if assumed}
						<p class="flex items-start gap-2 text-sm text-base-content/80">
							<span class="mt-0.5 badge shrink-0 badge-sm badge-warning">
								{m.assumption_badge()}
							</span>
							{m.makamlar_shape_total({ count: keys.length, classes: classes.length })}
						</p>
					{:else}
						<p>{m.makamlar_shape_total({ count: keys.length, classes: classes.length })}</p>
					{/if}
					{#if sameShape.length > 0}
						<div class="flex flex-wrap items-center gap-2">
							<span class="font-medium">{m.makamlar_shape_same({ name: makam.name })}</span>
							{#each sameShape as k (k)}
								<button
									class="btn btn-outline btn-sm"
									aria-label={m.makamlar_select_makam({ name: all[k].name })}
									onclick={() => select(k)}
								>
									{all[k].name}
								</button>
							{/each}
						</div>
					{:else}
						<p class="font-medium">{m.makamlar_shape_alone({ name: makam.name })}</p>
					{/if}
				</section>
				<section class="flex min-w-0 flex-col gap-2">
					<h2 class="font-display text-2xl font-semibold">{m.makamlar_chain_heading()}</h2>
					<ChainStrip
						{t}
						start={arc.start}
						length={makam.chain_arc_length}
						cells={stripCells}
						pitches={makam.pitches}
						tonic={makam.tonic}
						label={m.makamlar_chain_label({ name: makam.name })}
					/>
					<p>{m.makamlar_chain_arc({ length: makam.chain_arc_length })}</p>
					<p class="text-base-content/80 tabular-nums">
						{m.makamlar_chain_positions({ positions: arc.positions })}
					</p>
					<p class="flex items-center gap-2 font-medium">
						{#if makam.fits_in_chain_of_24}
							<CircleCheck class="size-5 shrink-0" aria-hidden="true" />
							{m.makamlar_chain_fits({ n: aeu.length })}
						{:else}
							<CircleX class="size-5 shrink-0" aria-hidden="true" />
							{m.makamlar_chain_not_fits({ n: aeu.length })}
						{/if}
					</p>
				</section>
			</div>
		</figcaption>
	</figure>

	{#snippet below()}
		<h2 class="mb-4 font-display text-2xl font-semibold">{m.makamlar_table_heading()}</h2>
		<div class="max-w-full overflow-x-auto">
			<table class="table">
				<thead>
					<tr class="whitespace-normal">
						<th scope="col">{m.makamlar_col_makam()}</th>
						<th scope="col">{m.makamlar_col_tonic()}</th>
						<th scope="col">{m.makamlar_col_steps()}</th>
						<th scope="col" class="text-right">{m.makamlar_col_major()}</th>
						<th scope="col" class="text-right">{m.makamlar_col_minor()}</th>
						<th scope="col" class="text-right">{m.makamlar_col_node_components()}</th>
						<th scope="col" class="text-right">{m.makamlar_col_chord_components()}</th>
						<th scope="col" class="text-right">{m.makamlar_col_arc()}</th>
						<th scope="col">{m.makamlar_col_fits({ n: aeu.length })}</th>
						<th scope="col">{m.makamlar_col_within()}</th>
					</tr>
				</thead>
				<tbody class="tabular-nums">
					{#each keys as k (k)}
						{@const row = all[k]}
						<tr class={[k === key && 'bg-base-200 font-semibold']}>
							<th scope="row">
								<span class="flex items-center gap-2">
									<button
										class="btn btn-ghost btn-sm"
										aria-label={m.makamlar_select_makam({ name: row.name })}
										aria-pressed={k === key}
										onclick={() => select(k)}
									>
										{row.name}
									</button>
									{#if k === key}
										<span class="badge badge-sm">{m.makamlar_selected()}</span>
									{/if}
								</span>
							</th>
							<td class="whitespace-nowrap">{row.tonic_name} ({row.tonic})</td>
							<td class="whitespace-nowrap">
								<span class="font-display tracking-widest">{row.symbols.join(' ')}</span>
								<span class="ml-2 text-base-content/70">{row.steps.join(' ')}</span>
							</td>
							<td class="text-right">{row.major_count}</td>
							<td class="text-right">{row.minor_count}</td>
							<td class="text-right">{row.node_components.length}</td>
							<td class="text-right">{row.chord_components.length}</td>
							<td class="text-right">{row.chain_arc_length}</td>
							<td>{row.fits_in_chain_of_24 ? m.makamlar_yes() : m.makamlar_no()}</td>
							<td>{row.within_aeu ? m.makamlar_yes() : m.makamlar_no()}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/snippet}
</ExplorerPage>

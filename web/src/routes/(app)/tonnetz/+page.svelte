<script lang="ts">
	// Etkileşimli düzlem kafes (brif 8.3). Sayılar data/tonnetz.json dosyasından,
	// akorlar ve komşuluklar TypeScript çekirdeğinden gelir.
	import { onDestroy } from 'svelte';
	import AudioLines from '@lucide/svelte/icons/audio-lines';
	import MousePointerClick from '@lucide/svelte/icons/mouse-pointer-click';
	import Play from '@lucide/svelte/icons/play';
	import VolumeX from '@lucide/svelte/icons/volume-x';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { DEFAULT_F0, player } from '#lib/audio.svelte.js';
	import ExplorerPage from '#lib/components/ExplorerPage.svelte';
	import ExportButtons from '#lib/components/ExportButtons.svelte';
	import Lattice, { type Mark } from '#lib/components/Lattice.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { tonnetz, type TetKey } from '#lib/data.js';
	import { pages } from '#lib/nav.js';
	import { prefs } from '#lib/prefs.svelte.js';
	import { chordKey, sameChord, TETS, Tonnetz, type Chord, type Op } from '#lib/tonnetz/index.js';

	const uid = $props.id();
	const OPS: Op[] = ['P', 'L', 'R'];
	const figure = pages.find((p) => p.id === '/tonnetz')!.figure;

	// Karşılaştırmanın dayanağı: listedeki en küçük bölünme (12-TET).
	const ref = Tonnetz.tet(TETS[0]);
	const CHORD_SECONDS = 1.4;
	const GAP_SECONDS = 0.3;
	const CENTS_PER_OCTAVE = 1200;

	let N = $state<number>(tonnetz['53'].N);
	let selected = $state<Chord | null>(null);
	let domain = $state(false);
	let svg = $state<SVGSVGElement>();
	let phase = $state<'ref' | 'own' | null>(null);
	let timers: ReturnType<typeof setTimeout>[] = [];

	const d = $derived(tonnetz[String(N) as TetKey]);
	const t = $derived(Tonnetz.tet(N));

	const number = $derived(new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 1 }));
	const chordName = (c: Chord) =>
		c.kind === 'M' ? m.chord_major({ root: c.root }) : m.chord_minor({ root: c.root });

	const neighbours = $derived(
		selected ? OPS.map((op) => ({ op, chord: t.op(op, selected!), step: d.steps[op] })) : []
	);
	const letters = $derived.by(() => {
		const out: Record<string, string> = {};
		for (const n of neighbours) {
			const key = chordKey(n.chord);
			out[key] = out[key] ? `${out[key]} ${n.op}` : n.op;
		}
		return out;
	});

	const chordMark = (c: Chord): Mark =>
		selected && sameChord(c, selected) ? 'focus' : letters[chordKey(c)] ? 'on' : 'off';
	const chordLabel = (c: Chord) => letters[chordKey(c)] ?? null;

	const roles = [
		() => m.tonnetz_role_root(),
		() => m.tonnetz_role_third(),
		() => m.tonnetz_role_fifth()
	];
	const voices = $derived(
		selected
			? t.pitches(selected).map((pitch, i) => ({
					role: roles[i](),
					pitch,
					hz: player.chordFrequencies(t, selected!)[i]
				}))
			: []
	);

	// Aynı akorun 12-TET karşılığı: kök, aynı frekans oranına en yakın 12-TET adımına taşınır.
	const refChord = $derived<Chord | null>(
		selected
			? { kind: selected.kind, root: Math.round((selected.root * ref.N) / t.N) % ref.N }
			: null
	);
	const cents = (tet: Tonnetz, kind: Chord['kind']) =>
		[kind === 'M' ? tet.b : tet.a, tet.fifth].map((s) =>
			number.format((CENTS_PER_OCTAVE * s) / tet.N)
		);
	const sameTuning = $derived(t.N === ref.N);

	function stopCompare() {
		timers.forEach(clearTimeout);
		timers = [];
		phase = null;
	}

	function select(c: Chord) {
		stopCompare();
		selected = c;
		player.chord(t, c);
	}

	function pick(n: number) {
		stopCompare();
		selected = null;
		N = n;
	}

	function compare() {
		if (!selected || !refChord || prefs.muted) return;
		stopCompare();
		// İki sürüm aynı kök frekansından çalınır. Fark yalnız üçlü ve beşlidedir.
		player.chordFromRoot(
			ref,
			selected.kind,
			t.frequency(selected.root, player.f0),
			CHORD_SECONDS,
			0
		);
		player.chord(t, selected, CHORD_SECONDS, CHORD_SECONDS + GAP_SECONDS);
		phase = 'ref';
		timers = [
			setTimeout(() => (phase = 'own'), (CHORD_SECONDS + GAP_SECONDS) * 1000),
			setTimeout(() => (phase = null), (2 * CHORD_SECONDS + GAP_SECONDS) * 1000)
		];
	}

	onDestroy(stopCompare);
</script>

<Seo title={m.tonnetz_title()} description={m.tonnetz_description()} />

<ExplorerPage
	notebook="01-kurulum-ve-torus"
	{figure}
	title={m.tonnetz_title()}
	lede={m.tonnetz_lede()}
>
	{#snippet rail()}
		<fieldset class="fieldset min-w-0 gap-3 p-0">
			<legend class="fieldset-legend text-base">{m.tonnetz_n_legend()}</legend>
			<div class="join">
				{#each TETS as n (n)}
					<input
						class="btn join-item flex-1 font-display text-lg tabular-nums"
						type="radio"
						name="{uid}-n"
						aria-label={String(n)}
						checked={n === N}
						onchange={() => pick(n)}
					/>
				{/each}
			</div>
			<label class="label items-start text-sm whitespace-normal text-base-content">
				<input type="checkbox" class="toggle shrink-0 toggle-sm" bind:checked={domain} />
				{m.tonnetz_domain_toggle()}
			</label>
		</fieldset>

		<section
			aria-labelledby="{uid}-chord"
			class="flex flex-col gap-3 border-t-[1.5px] border-base-content pt-4"
		>
			<h2 id="{uid}-chord" class="font-display text-xl font-semibold">
				{m.tonnetz_chord_heading()}
			</h2>
			{#if selected}
				<div class="flex items-center justify-between gap-3">
					<p class="font-display text-4xl leading-none font-bold tabular-nums" aria-live="polite">
						{chordName(selected)}
					</p>
					<button
						class="btn btn-sm"
						aria-label={m.tonnetz_play_label({ chord: chordName(selected) })}
						onclick={() => selected && select(selected)}
					>
						<Play class="size-4" aria-hidden="true" />
						{m.tonnetz_play()}
					</button>
				</div>
				<div class="max-w-full overflow-x-auto">
					<table class="table table-sm tabular-nums">
						<thead>
							<tr>
								<th>{m.tonnetz_col_role()}</th>
								<th class="text-right">{m.tonnetz_col_pitch()}</th>
								<th class="text-right">{m.tonnetz_col_frequency()}</th>
							</tr>
						</thead>
						<tbody>
							{#each voices as v (v.role)}
								<tr>
									<th>{v.role}</th>
									<td class="text-right font-semibold">{v.pitch}</td>
									<td class="text-right">{m.tonnetz_hz({ value: number.format(v.hz) })}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<div role="group" aria-label={m.tonnetz_moves_label()} class="grid grid-cols-3 gap-2">
					{#each neighbours as n (n.op)}
						<button
							class="btn h-auto flex-col gap-0.5 py-2"
							aria-label={m.tonnetz_move_label({ op: n.op, chord: chordName(n.chord) })}
							onclick={() => select(n.chord)}
						>
							<span class="font-display text-2xl leading-none font-bold">{n.op}</span>
							<span class="text-sm font-medium tabular-nums">{chordName(n.chord)}</span>
							<span class="text-xs font-normal text-base-content/70 tabular-nums">
								{m.tonnetz_steps({ count: n.step })}
							</span>
						</button>
					{/each}
				</div>
			{:else}
				<div role="status" class="alert items-start">
					<MousePointerClick class="size-6 shrink-0" aria-hidden="true" />
					<div>
						<h3 class="font-bold">{m.tonnetz_empty_title()}</h3>
						<p>{m.tonnetz_empty_body()}</p>
					</div>
				</div>
			{/if}
		</section>

		<section
			aria-labelledby="{uid}-sound"
			class="flex flex-col gap-3 border-t-[1.5px] border-base-content pt-4"
		>
			<h2 id="{uid}-sound" class="font-display text-xl font-semibold">
				{m.tonnetz_sound_heading()}
			</h2>
			<div class="flex flex-col gap-2">
				<div class="flex items-baseline justify-between gap-3">
					<label for="{uid}-f0">{m.tonnetz_f0_label()}</label>
					<output for="{uid}-f0" class="font-display text-lg font-semibold tabular-nums">
						{m.tonnetz_hz({ value: number.format(player.f0) })}
					</output>
				</div>
				<input
					id="{uid}-f0"
					type="range"
					class="range w-full range-sm"
					min={DEFAULT_F0 / 2}
					max={DEFAULT_F0 * 2}
					step="1"
					bind:value={player.f0}
				/>
			</div>
			<button class="btn" disabled={!selected || sameTuning || prefs.muted} onclick={compare}>
				<AudioLines class="size-5" aria-hidden="true" />
				{m.tonnetz_compare_button({ ref: ref.N, n: t.N })}
			</button>
			{#if prefs.muted}
				<p class="flex items-start gap-2 text-sm">
					<VolumeX class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
					{m.tonnetz_muted()}
				</p>
			{:else if sameTuning}
				<p class="text-sm text-base-content/80">{m.tonnetz_compare_same({ ref: ref.N })}</p>
			{:else if !selected || !refChord}
				<p class="text-sm text-base-content/80">{m.tonnetz_compare_need()}</p>
			{:else}
				<ol class="flex flex-col gap-1" aria-live="polite">
					{#each [{ id: 'ref', tet: ref, chord: refChord }, { id: 'own', tet: t, chord: selected }] as row (row.id)}
						{@const active = phase === row.id}
						<li
							class={[
								'flex flex-wrap items-center gap-x-2 border-l-4 px-2 py-1 tabular-nums',
								active ? 'border-base-content bg-base-200 font-bold' : 'border-transparent'
							]}
						>
							<span>
								{row.id === 'ref'
									? m.tonnetz_compare_row_ref({ n: row.tet.N })
									: m.tonnetz_compare_row({ n: row.tet.N, chord: chordName(row.chord) })}
							</span>
							{#if active}
								<span class="badge badge-sm badge-accent">
									<span class="status animate-pulse status-sm" aria-hidden="true"></span>
									{m.tonnetz_compare_playing()}
								</span>
							{/if}
						</li>
					{/each}
				</ol>
				<div class="max-w-full overflow-x-auto">
					<table class="table table-sm tabular-nums">
						<caption class="pb-1 text-left text-sm text-base-content/80">
							{m.tonnetz_cents_caption()}
						</caption>
						<thead>
							<tr>
								<th>{m.tonnetz_cents_division()}</th>
								<th class="text-right">{m.tonnetz_role_third()}</th>
								<th class="text-right">{m.tonnetz_role_fifth()}</th>
							</tr>
						</thead>
						<tbody>
							{#each [ref, t] as tet (tet.N)}
								{@const [third, fifth] = cents(tet, selected.kind)}
								<tr>
									<th>{tet.N}</th>
									<td class="text-right">{third}</td>
									<td class="text-right">{fifth}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</section>
	{/snippet}

	<figure class="flex min-w-0 flex-col gap-4">
		<div class="max-w-full overflow-x-auto">
			<div class="min-w-[44rem]">
				{#key N}
					<Lattice
						{t}
						{chordMark}
						{chordLabel}
						{domain}
						onchord={select}
						bind:svg
						class="max-h-[80dvh]"
					/>
				{/key}
			</div>
		</div>
		<figcaption class="flex flex-col gap-3 px-2">
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="flex flex-col gap-2">
					<Legend />
					<ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
						<li class="flex items-center gap-2">
							<span class="size-4 shrink-0 border-[3px] border-base-content" aria-hidden="true"
							></span>
							{m.tonnetz_legend_selected()}
						</li>
						<li>{m.tonnetz_legend_neighbours()}</li>
						{#if domain}
							<li class="flex items-center gap-2">
								<span
									class="w-6 shrink-0 border-t-[3px] border-dashed border-base-content"
									aria-hidden="true"
								></span>
								{m.tonnetz_legend_domain()}
							</li>
						{/if}
					</ul>
				</div>
				<ExportButtons {svg} name="tonnetz-{t.N}" />
			</div>
		</figcaption>
	</figure>

	{#snippet below()}
		<h2 class="pb-4 font-display text-2xl font-semibold">
			{m.tonnetz_stats_heading({ n: d.N })}
		</h2>
		<div class="grid gap-x-10 gap-y-6 md:grid-cols-3">
			{#snippet stat(label: string, value: string | number)}
				<tr>
					<th class="text-base font-normal">{label}</th>
					<td class="text-right font-display text-lg font-semibold">{value}</td>
				</tr>
			{/snippet}
			<div class="max-w-full min-w-0 overflow-x-auto">
				<table class="table table-sm tabular-nums">
					<caption class="pb-1 text-left font-display text-lg font-semibold">
						{m.tonnetz_stats_intervals()}
					</caption>
					<tbody>
						{@render stat(m.tonnetz_stats_minor_third(), m.tonnetz_steps({ count: d.a }))}
						{@render stat(m.tonnetz_stats_major_third(), m.tonnetz_steps({ count: d.b }))}
						{@render stat(m.tonnetz_stats_fifth(), m.tonnetz_steps({ count: d.fifth }))}
					</tbody>
				</table>
			</div>
			<div class="max-w-full min-w-0 overflow-x-auto">
				<table class="table table-sm tabular-nums">
					<caption class="pb-1 text-left font-display text-lg font-semibold">
						{m.tonnetz_stats_counts()}
					</caption>
					<tbody>
						{@render stat(m.tonnetz_stats_nodes(), d.nodes)}
						{@render stat(m.tonnetz_stats_edges(), d.edges)}
						{@render stat(m.tonnetz_stats_triangles(), d.triangles)}
						{@render stat(
							m.tonnetz_stats_euler(),
							m.tonnetz_stats_euler_value({
								nodes: d.nodes,
								edges: d.edges,
								triangles: d.triangles,
								euler: d.euler
							})
						)}
					</tbody>
				</table>
			</div>
			<div class="max-w-full min-w-0 overflow-x-auto">
				<table class="table table-sm tabular-nums">
					<caption class="pb-1 text-left font-display text-lg font-semibold">
						{m.tonnetz_stats_moves()}
					</caption>
					<tbody>
						{#each OPS as op (op)}
							{@render stat(m.tonnetz_stats_move({ op }), m.tonnetz_steps({ count: d.steps[op] }))}
						{/each}
						{#if d.steps.P + d.steps.L === d.steps.R}
							{@render stat(
								m.tonnetz_stats_sum(),
								m.tonnetz_stats_sum_value({ p: d.steps.P, l: d.steps.L, r: d.steps.R })
							)}
						{/if}
					</tbody>
				</table>
			</div>
		</div>
	{/snippet}
</ExplorerPage>

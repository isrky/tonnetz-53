<script lang="ts">
	// Uzaklık ısı haritası ve çap (brif 4.3).
	// Uzaklıklar canlı hesaplanır. Çap ve altıgen sınırı data/diameter.json'dan gelir.
	import Check from '@lucide/svelte/icons/check';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import X from '@lucide/svelte/icons/x';
	import { m } from '#lib/paraglide/messages.js';
	import ExplorerPage from '#lib/components/ExplorerPage.svelte';
	import ExportButtons from '#lib/components/ExportButtons.svelte';
	import Lattice, { HEAT_FLIP, heatFor, type Mark } from '#lib/components/Lattice.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { player } from '#lib/audio.svelte.js';
	import { diameter } from '#lib/data.js';
	import { pages } from '#lib/nav.js';
	import { TETS, Tonnetz } from '#lib/tonnetz/index.js';

	type DiameterKey = keyof typeof diameter;
	type Mode = 'distance' | 'pitch';

	const page = pages.find((p) => p.id === '/cap')!;
	const DEFAULT_N = Math.max(...TETS);
	const DEFAULT_SOURCE = 0;
	const TONE_SECONDS = 0.4;
	/** Bundan büyük N için kafes dar ekranda yatay kaydırılır. */
	const WIDE_FROM = TETS[1];

	let N = $state<number>(DEFAULT_N);
	let source = $state(DEFAULT_SOURCE);
	let mode = $state<Mode>('distance');
	let svg = $state<SVGSVGElement>();

	const t = $derived(Tonnetz.tet(N));
	const entry = $derived(diameter[String(N) as DiameterKey]);
	const dist = $derived(t.distancesFrom(source));
	/** Bir düğümün komşu sayısı. Altıgen kafeste d uzaklıktaki halka en çok degree · d nokta içerir. */
	const degree = $derived(t.neighbors(DEFAULT_SOURCE).length);
	const ringBound = (d: number) => (d === 0 ? 1 : degree * d);

	const distribution = $derived(
		Array.from({ length: entry.diameter + 1 }, (_, d) => ({
			d,
			count: dist.filter((x) => x === d).length,
			max: ringBound(d)
		}))
	);
	const barScale = $derived(Math.max(...distribution.map((r) => Math.max(r.count, r.max))));

	const rows = Object.entries(diameter)
		.map(([key, value]) => ({
			n: Number(key),
			diameter: value.diameter,
			bound: value.hexagonal_bound,
			holds: Number(key) <= value.hexagonal_bound
		}))
		.sort((p, q) => p.n - q.n);
	const allHold = rows.every((r) => r.holds);

	// Isı, uzaklık / çap oranından üretilir. Değeri taşıyan, düğümdeki sayıdır.
	const heatOf = (d: number) => heatFor(d / entry.diameter);
	const nodeMark = (p: number): Mark => (p === source ? 'focus' : 'off');
	const nodeHeat = (p: number) => heatOf(dist[p]);
	const nodeLabel = (p: number) => String(mode === 'distance' ? dist[p] : p);

	function pick(p: number) {
		source = p;
		player.pitch(t, p, TONE_SECONDS);
	}
</script>

<Seo title={m.cap_title()} description={m.cap_description()} />

<ExplorerPage
	notebook="04-cap"
	figure={page.figure}
	title={m.cap_title()}
	lede={m.cap_lede({ n: N, diameter: entry.diameter })}
>
	{#snippet rail()}
		<p class="leading-relaxed">{m.cap_distance_def()}</p>

		<fieldset class="fieldset p-0">
			<legend class="fieldset-legend text-base">{m.cap_n_legend()}</legend>
			<div class="join">
				{#each TETS as n (n)}
					<input
						class="btn join-item tabular-nums"
						type="radio"
						name="cap-n"
						aria-label={String(n)}
						value={n}
						bind:group={N}
						onchange={() => (source = DEFAULT_SOURCE)}
					/>
				{/each}
			</div>
		</fieldset>

		<fieldset class="fieldset p-0">
			<legend class="fieldset-legend text-base">{m.cap_mode_legend()}</legend>
			<div class="join">
				<input
					class="btn join-item"
					type="radio"
					name="cap-mode"
					aria-label={m.cap_mode_distance()}
					value="distance"
					bind:group={mode}
				/>
				<input
					class="btn join-item"
					type="radio"
					name="cap-mode"
					aria-label={m.cap_mode_pitch()}
					value="pitch"
					bind:group={mode}
				/>
			</div>
		</fieldset>

		<div class="flex flex-col gap-2">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<p class="font-display text-xl font-semibold tabular-nums" aria-live="polite">
					{m.cap_source({ pitch: source })}
				</p>
				<button
					class="btn btn-sm"
					disabled={source === DEFAULT_SOURCE}
					onclick={() => (source = DEFAULT_SOURCE)}
				>
					<RotateCcw class="size-4" aria-hidden="true" />
					{m.cap_source_reset({ pitch: DEFAULT_SOURCE })}
				</button>
			</div>
			<p class="text-sm text-base-content/80">{m.cap_source_hint()}</p>
		</div>

		<section class="flex flex-col gap-1 border-t-[1.5px] border-base-content pt-4">
			<h2 class="font-display text-xl font-semibold">{m.cap_diameter_heading()}</h2>
			<p class="font-display text-3xl font-bold tabular-nums">
				{m.cap_diameter_line({ n: N, diameter: entry.diameter })}
			</p>
		</section>

		<section class="flex flex-col gap-3 border-t-[1.5px] border-base-content pt-4">
			<h2 class="font-display text-xl font-semibold">{m.cap_distribution_heading()}</h2>
			<ol class="flex flex-col gap-1.5">
				{#each distribution as row (row.d)}
					<li
						class="grid grid-cols-[3.5rem_minmax(0,1fr)_4rem] items-center gap-2 tabular-nums"
						aria-label={m.cap_distribution_row({ d: row.d, count: row.count, max: row.max })}
					>
						<span class="font-semibold" aria-hidden="true">
							{m.cap_distribution_d({ d: row.d })}
						</span>
						<svg
							viewBox="0 0 {barScale} 10"
							preserveAspectRatio="none"
							class="h-5 w-full overflow-visible"
							aria-hidden="true"
						>
							<rect x="0" y="0" width={row.count} height="10" class="fill-primary" />
							<rect
								x="0"
								y="0"
								width={row.max}
								height="10"
								class="fill-none stroke-base-content stroke-[1.5] [stroke-dasharray:4_3] [vector-effect:non-scaling-stroke]"
							/>
						</svg>
						<span class="text-right font-semibold" aria-hidden="true">
							{m.cap_distribution_count({ count: row.count, max: row.max })}
						</span>
					</li>
				{/each}
			</ol>
			<p class="text-sm leading-relaxed text-base-content/80">{m.cap_distribution_caption()}</p>
		</section>

		<section class="flex flex-col gap-3 border-t-[1.5px] border-base-content pt-4">
			<h2 class="font-display text-xl font-semibold">{m.cap_bound_heading()}</h2>
			<p class="leading-relaxed">{m.cap_bound_text({ degree })}</p>
			<p class="font-display text-2xl font-bold tabular-nums">
				{m.cap_bound_inequality({ n: N, d: entry.diameter, bound: entry.hexagonal_bound })}
			</p>
			<p class="flex items-start gap-2 text-sm leading-relaxed text-base-content/80">
				<span class="mt-0.5 badge shrink-0 badge-sm">{m.cap_observation_badge()}</span>
				{allHold ? m.cap_bound_ok({ count: rows.length }) : m.cap_bound_fail()}
			</p>
		</section>
	{/snippet}

	<figure class="flex flex-col gap-4">
		<!-- Dar ekranda büyük kafesler küçülmesin diye şekil kendi içinde yatay kayar. -->
		<div class="max-w-full overflow-x-auto">
			<Lattice
				{t}
				domain
				{nodeMark}
				{nodeHeat}
				{nodeLabel}
				nodeName={(p) => `${p}: ${dist[p]}`}
				onnode={pick}
				bind:svg
				class={N > WIDE_FROM ? 'min-w-[44rem] lg:min-w-0' : ''}
			/>
		</div>
		<figcaption class="flex flex-col gap-3 px-2">
			<p class="max-w-prose leading-relaxed">{m.cap_figure_caption({ n: N, source })}</p>
			<div class="flex flex-wrap items-center gap-x-6 gap-y-3">
				<ol class="flex items-center gap-1" aria-label={m.cap_legend_label()}>
					{#each distribution as row (row.d)}
						<li>
							<svg viewBox="0 0 56 56" class="size-10" role="img" aria-label={String(row.d)}>
								{#if row.d === 0}
									<circle
										cx="28"
										cy="28"
										r="23"
										class="fill-accent stroke-base-content stroke-[5]"
									/>
								{:else}
									<circle cx="28" cy="28" r="23" class="fill-base-100" />
									<circle
										cx="28"
										cy="28"
										r="23"
										fill-opacity={heatOf(row.d)}
										class="fill-primary stroke-base-content/60 stroke-2"
									/>
								{/if}
								<text
									x="28"
									y="28"
									text-anchor="middle"
									dominant-baseline="central"
									class={[
										'font-display text-[22px] font-semibold tabular-nums',
										row.d === 0
											? 'fill-accent-content'
											: heatOf(row.d) > HEAT_FLIP
												? 'fill-primary-content'
												: 'fill-base-content'
									]}
								>
									{row.d}
								</text>
							</svg>
						</li>
					{/each}
				</ol>
				<ExportButtons {svg} name="tonnetz-{N}-uzaklik-{source}" />
			</div>
			<ul class="flex max-w-prose flex-col gap-1 text-sm leading-relaxed text-base-content/80">
				<li>{m.cap_legend_source()}</li>
				<li>{m.cap_legend_heat()}</li>
				<li>{m.cap_legend_domain()}</li>
			</ul>
		</figcaption>
	</figure>

	{#snippet below()}
		<h2 class="pb-4 font-display text-2xl font-semibold">{m.cap_table_heading()}</h2>
		<div class="max-w-full overflow-x-auto">
			<table class="table max-w-4xl text-base tabular-nums">
				<thead>
					<tr class="text-base text-base-content">
						<th scope="col">{m.cap_col_n()}</th>
						<th scope="col">{m.cap_col_diameter()}</th>
						<th scope="col">{m.cap_col_bound()}</th>
						<th scope="col">{m.cap_col_check()}</th>
					</tr>
				</thead>
				<tbody>
					{#each rows as row (row.n)}
						<tr class={row.n === N ? 'bg-base-200 font-bold' : ''}>
							<th scope="row">
								<span class="flex items-center gap-2">
									{row.n}
									{#if row.n === N}
										<span class="badge badge-sm">{m.cap_table_selected()}</span>
									{/if}
								</span>
							</th>
							<td>{row.diameter}</td>
							<td>{row.bound}</td>
							<td>
								<span class="flex items-center gap-2">
									{#if row.holds}
										<Check class="size-4" aria-hidden="true" />
										{m.cap_check_yes()}
									{:else}
										<X class="size-4" aria-hidden="true" />
										{m.cap_check_no()}
									{/if}
								</span>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/snippet}
</ExplorerPage>

<script lang="ts">
	// PL, PR ve LR çevrimlerinin adım adım canlandırması.
	// Bileşim kuralı: "PL", önce P, sonra L demektir. Sayılar data/ ve TypeScript çekirdeğinden gelir.
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import StepBack from '@lucide/svelte/icons/step-back';
	import StepForward from '@lucide/svelte/icons/step-forward';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import { m } from '#lib/paraglide/messages.js';
	import { player } from '#lib/audio.svelte.js';
	import ExplorerPage from '#lib/components/ExplorerPage.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { cycles, tonnetz, type TetKey } from '#lib/data.js';
	import { pages } from '#lib/nav.js';
	import { gcd, Tonnetz, WORDS, type Chord, type Word } from '#lib/tonnetz/index.js';
	import CyclePanel from './CyclePanel.svelte';

	// Karşılaştırılan iki bölünme. Anahtarlar data/ dosyalarındaki kayıtları seçer.
	const SMALL: TetKey = '12';
	const LARGE: TetKey = '53';
	const SPEEDS = { min: 1, max: 10, initial: 3 };

	const figure = pages.find((p) => p.id === '/cevrimler')!.figure;
	const keys = Object.keys(cycles) as TetKey[];
	const make = (k: TetKey) => new Tonnetz(tonnetz[k].N, tonnetz[k].a, tonnetz[k].b);
	const small = make(SMALL);
	const large = make(LARGE);

	let word = $state<Word>('PL');
	let step = $state(0);
	let playing = $state(false);
	let speed = $state(SPEEDS.initial);
	let sound = $state(false);
	let reducedMotion = $state(false);

	const lengths = $derived({
		small: cycles[SMALL][word].length,
		large: cycles[LARGE][word].length
	});
	const maxStep = $derived(Math.max(lengths.small, lengths.large));
	const largeChords = $derived(large.cycle(word));

	const chordName = (c: Chord) =>
		c.kind === 'M' ? m.chord_major({ root: c.root }) : m.chord_minor({ root: c.root });

	const result = (k: TetKey) => {
		const c = cycles[k][word];
		const args = { n: tonnetz[k].N, word, total: tonnetz[k].triangles, length: c.length };
		return c.hamiltonian ? m.cevrimler_result_hamiltonian(args) : m.cevrimler_result_closed(args);
	};

	/** Adımı değiştirir. İstenirse varılan akoru kısa çalar (yalnızca kullanıcı başlattıktan sonra). */
	function go(next: number) {
		step = Math.max(0, Math.min(maxStep, next));
		if (sound) {
			const chord = largeChords[step % largeChords.length];
			player.chord(large, chord, Math.min(0.5, 0.9 / speed));
		}
	}

	function togglePlay() {
		if (playing) {
			playing = false;
			return;
		}
		if (reducedMotion) return;
		if (step >= maxStep) step = 0;
		playing = true;
	}

	function manual(next: number) {
		playing = false;
		go(next);
	}

	function reset() {
		playing = false;
		step = 0;
	}

	function chooseWord(w: Word) {
		word = w;
		reset();
	}

	$effect(() => {
		const query = window.matchMedia('(prefers-reduced-motion: reduce)');
		const update = () => {
			reducedMotion = query.matches;
			if (query.matches) playing = false;
		};
		update();
		query.addEventListener('change', update);
		return () => query.removeEventListener('change', update);
	});

	$effect(() => {
		if (!playing) return;
		const id = setInterval(() => {
			if (step >= maxStep) playing = false;
			else go(step + 1);
		}, 1000 / speed);
		return () => clearInterval(id);
	});

	// Teorem adayının tablodaki değerlerle karşılaştırması (ispat değildir).
	const rows = keys.map((k) => {
		const d = tonnetz[k];
		const shift: Record<Word, number> = { PL: d.b, PR: d.a, LR: d.a + d.b };
		return {
			key: k,
			d,
			cells: WORDS.map((w) => ({
				word: w,
				length: cycles[k][w].length,
				hamiltonian: cycles[k][w].hamiltonian,
				agrees: cycles[k][w].length === (2 * d.N) / gcd(d.N, shift[w])
			}))
		};
	});
	const cellCount = rows.length * WORDS.length;
	const mismatches = rows.flatMap((r) => r.cells).filter((c) => !c.agrees).length;
</script>

<Seo title={m.cevrimler_seo_title()} description={m.cevrimler_seo_description()} />

<ExplorerPage
	notebook="03-cevrimler-ve-t2"
	{figure}
	title={m.cevrimler_title()}
	lede={m.cevrimler_lede()}
>
	{#snippet rail()}
		<fieldset class="fieldset gap-3 p-0">
			<legend class="fieldset-legend text-base">{m.cevrimler_word_legend()}</legend>
			<div class="join">
				{#each WORDS as w (w)}
					<input
						type="radio"
						name="cevrimler-word"
						class="btn join-item flex-1 rounded-none font-display text-base"
						aria-label={m.cevrimler_word_option({ word: w })}
						checked={word === w}
						onchange={() => chooseWord(w)}
					/>
				{/each}
			</div>
			<p class="text-base leading-relaxed text-base-content/80">
				{m.cevrimler_order_rule({
					word,
					first: word[0],
					second: word[1],
					start: chordName(largeChords[0])
				})}
			</p>
		</fieldset>

		<div class="border-t-[1.5px] border-base-content pt-2">
			<fieldset class="fieldset gap-3 p-0">
				<legend class="fieldset-legend text-base">{m.cevrimler_transport_legend()}</legend>
				<div class="flex flex-wrap items-center gap-2">
					<button
						class="btn min-w-36 rounded-none btn-primary"
						onclick={togglePlay}
						disabled={reducedMotion}
						aria-pressed={playing}
					>
						{#if playing}
							<Pause class="size-5" aria-hidden="true" />
							{m.cevrimler_pause()}
						{:else}
							<Play class="size-5" aria-hidden="true" />
							{m.cevrimler_play()}
						{/if}
					</button>
					<div class="join">
						<button
							class="btn join-item btn-square rounded-none"
							onclick={() => manual(step - 1)}
							disabled={step <= 0}
							aria-label={m.cevrimler_step_back()}
							title={m.cevrimler_step_back()}
						>
							<StepBack class="size-5" aria-hidden="true" />
						</button>
						<button
							class="btn join-item btn-square rounded-none"
							onclick={() => manual(step + 1)}
							disabled={step >= maxStep}
							aria-label={m.cevrimler_step_forward()}
							title={m.cevrimler_step_forward()}
						>
							<StepForward class="size-5" aria-hidden="true" />
						</button>
						<button
							class="btn join-item btn-square rounded-none"
							onclick={reset}
							disabled={step <= 0}
							aria-label={m.cevrimler_reset()}
							title={m.cevrimler_reset()}
						>
							<RotateCcw class="size-5" aria-hidden="true" />
						</button>
					</div>
				</div>
				{#if reducedMotion}
					<p class="text-sm leading-relaxed text-base-content/80">{m.cevrimler_reduced_motion()}</p>
				{/if}
				<div class="flex flex-col gap-1">
					<label class="flex items-baseline justify-between gap-3 text-base" for="cevrimler-speed">
						<span class="font-semibold">{m.cevrimler_speed()}</span>
						<span class="text-base-content/80 tabular-nums">
							{m.cevrimler_speed_value({ count: speed })}
						</span>
					</label>
					<input
						id="cevrimler-speed"
						type="range"
						class="range w-full range-sm"
						min={SPEEDS.min}
						max={SPEEDS.max}
						step="1"
						bind:value={speed}
					/>
				</div>
				<label class="label gap-3 text-base whitespace-normal text-base-content">
					<input type="checkbox" class="toggle" bind:checked={sound} />
					<Volume2 class="size-5 shrink-0" aria-hidden="true" />
					{m.cevrimler_sound({ n: large.N })}
				</label>
			</fieldset>
		</div>
	{/snippet}

	<div class="flex flex-col gap-6">
		<div class="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
			<CyclePanel t={small} {word} {step} length={lengths.small} result={result(SMALL)} />
			<CyclePanel t={large} {word} {step} length={lengths.large} result={result(LARGE)} />
		</div>
		<div class="flex flex-col gap-2 px-2">
			<Legend />
			<p class="max-w-prose text-sm leading-relaxed text-base-content/80">
				{m.cevrimler_state_legend()}
				{m.cevrimler_domain_note()}
			</p>
		</div>
	</div>

	{#snippet below()}
		<div class="flex flex-col gap-4">
			<h2 class="font-display text-2xl font-semibold">{m.cevrimler_table_heading()}</h2>
			<div class="max-w-full overflow-x-auto">
				<table class="table table-sm text-base tabular-nums sm:table-md">
					<caption class="sr-only">{m.cevrimler_table_caption()}</caption>
					<thead>
						<tr class="border-base-content text-base text-base-content">
							<th scope="col">{m.cevrimler_table_n()}</th>
							<th scope="col">{m.cevrimler_table_intervals()}</th>
							<th scope="col">{m.cevrimler_table_steps()}</th>
							{#each WORDS as w (w)}
								<th scope="col">{w}</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						{#each rows as row (row.key)}
							<tr>
								<th scope="row" class="font-display text-xl">{row.d.N}</th>
								<td>({row.d.a}, {row.d.b}, {row.d.fifth})</td>
								<td>{row.d.steps.P}, {row.d.steps.L}, {row.d.steps.R}</td>
								{#each row.cells as cell (cell.word)}
									<td class={cell.word === word ? 'font-bold' : ''}>
										<span class="inline-flex items-center gap-2">
											{cell.length}
											{#if cell.hamiltonian}
												<span
													class="badge rounded-none badge-outline badge-sm font-bold"
													role="img"
													aria-label={m.cevrimler_table_hamiltonian_note()}
												>
													{m.cevrimler_table_hamiltonian_mark()}
												</span>
											{/if}
										</span>
									</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="flex items-center gap-2 text-sm text-base-content/80">
				<span class="badge rounded-none badge-outline badge-sm font-bold" aria-hidden="true">
					{m.cevrimler_table_hamiltonian_mark()}
				</span>
				{m.cevrimler_table_hamiltonian_note()}
			</p>
			<p class="flex max-w-prose flex-col gap-2 text-lg leading-relaxed">
				<span class="badge rounded-none badge-warning">{m.cevrimler_theorem_badge()}</span>
				<span>{m.cevrimler_theorem()}</span>
				<span class="text-base text-base-content/80">
					{mismatches === 0
						? m.cevrimler_theorem_status({ count: cellCount })
						: m.cevrimler_theorem_mismatch({ count: mismatches })}
				</span>
			</p>
		</div>
	{/snippet}
</ExplorerPage>

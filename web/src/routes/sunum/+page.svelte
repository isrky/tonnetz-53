<script lang="ts">
	// Sunum kipi: jüri sunumu için sabit sıralı, ok tuşlarıyla ilerleyen tam ekran adımlar.
	// Her adım bir hesaplanmış sayı, bir başlık, bir iki cümle ve hazır bir şekil gösterir.
	// Bütün sayılar data/ dosyalarından ya da TypeScript çekirdeğinden gelir.
	import { onMount } from 'svelte';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Maximize from '@lucide/svelte/icons/maximize';
	import Minimize from '@lucide/svelte/icons/minimize';
	import X from '@lucide/svelte/icons/x';
	import { m } from '#lib/paraglide/messages.js';
	import Lattice, { heatFor, type Mark } from '#lib/components/Lattice.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import Torus from '#lib/components/Torus.svelte';
	import { aeu, chain, cycles, diameter, makams, tonnetz, type TetKey } from '#lib/data.js';
	import { href } from '#lib/nav.js';
	import { chordKey, sameChord, Tonnetz, type Chord } from '#lib/tonnetz/index.js';

	// Ana bölünme, AEU verisinin hesaplandığı N'dir. Karşılaştırma bölünmesi en küçük N'dir.
	const mainKey = String(aeu.N) as TetKey;
	const refKey = Object.keys(tonnetz)[0] as TetKey;
	const main = Tonnetz.tet(tonnetz[mainKey].N);
	const ref = Tonnetz.tet(tonnetz[refKey].N);
	const counts = tonnetz[mainKey];
	const WORD = 'PL';
	/** Kafes vektörü, eksi işaretiyle: "5, −6". */
	const vector = (v: number[]) => v.map((x) => (x < 0 ? `−${-x}` : String(x))).join(', ');
	/** Çevrimin majör akorlardaki öteleme adımı (0 ile N/2 arasında). */
	const shift = Math.min(counts.translations[WORD], main.N - counts.translations[WORD]);

	// Adım 2: bir akor ve P, L, R komşuları.
	const start: Chord = { kind: 'M', root: 0 };
	const plr = (['P', 'L', 'R'] as const).map((op) => ({ op, chord: main.op(op, start) }));
	const plrMark = (c: Chord): Mark =>
		sameChord(c, start) ? 'focus' : plr.some((n) => sameChord(n.chord, c)) ? 'on' : 'off';
	const plrLabel = (c: Chord) => plr.find((n) => sameChord(n.chord, c))?.op ?? null;

	// Adım 4: AEU zinciri.
	const aeuPitches = new Set(aeu.pitches);
	const aeuChords = new Set((aeu.chords as Chord[]).map(chordKey));
	const formulaRange = chain[mainKey].formula_range;

	// Adım 7: uzaklıklar.
	const dist = diameter[mainKey].distances_from_0;
	const diam = diameter[mainKey].diameter;

	// Adım 8: en çok akor içeren dizi ile hiç üçgen içermeyen ilk dizi.
	const makamList = Object.values(makams.makams);
	const count = (k: (typeof makamList)[number]) => k.major_count + k.minor_count;
	const rich = makamList.reduce((best, k) => (count(k) > count(best) ? k : best));
	const bare = makamList.find((k) => count(k) === 0);
	const makamFigures = [rich, ...(bare ? [bare] : [])].map((k) => {
		const pitches = new Set(k.pitches);
		const chords = new Set((k.chords as Chord[]).map(chordKey));
		return {
			name: k.name,
			nodeMark: (p: number): Mark => (p === k.tonic ? 'focus' : pitches.has(p) ? 'on' : 'faint'),
			chordMark: (c: Chord): Mark => (chords.has(chordKey(c)) ? 'on' : 'off')
		};
	});

	type Figure =
		| 'lattice'
		| 'plr'
		| 'torus'
		| 'aeu'
		| 'cycle-ref'
		| 'cycle-main'
		| 'heat'
		| 'makams'
		| 'results';
	type Step = {
		figure: Figure;
		numeral: string;
		nav: string;
		title: string;
		text?: string;
		assumption?: string;
		/** İspatı henüz yazılmamış sav için “Teorem adayı” notu. */
		candidate?: string;
	};

	const cycleRef = cycles[refKey][WORD];
	const cycleMain = cycles[mainKey][WORD];

	const steps = $derived<Step[]>([
		{
			figure: 'lattice',
			numeral: String(main.N),
			nav: m.sunum_s1_nav(),
			title: m.sunum_s1_title({ pitches: aeu.length, n: main.N }),
			text: m.sunum_s1_text({ n: main.N })
		},
		{
			figure: 'plr',
			numeral: String(counts.triangles),
			nav: m.sunum_s2_nav(),
			title: m.sunum_s2_title(),
			text: m.sunum_s2_text({
				nodes: counts.nodes,
				edges: counts.edges,
				triangles: counts.triangles
			})
		},
		{
			figure: 'torus',
			numeral: String(counts.euler),
			nav: m.sunum_s3_nav(),
			title: m.sunum_s3_title(),
			text: m.sunum_s3_text({
				nodes: counts.nodes,
				edges: counts.edges,
				triangles: counts.triangles,
				euler: counts.euler,
				v1: vector(counts.kernel_basis[0]),
				v2: vector(counts.kernel_basis[1])
			}),
			candidate: m.sunum_s3_candidate()
		},
		{
			figure: 'aeu',
			numeral: String(aeu.total),
			nav: m.sunum_s4_nav(),
			title: m.sunum_s4_title({ n: aeu.length, total: aeu.total }),
			text: m.sunum_s4_text({
				n: aeu.length,
				major: aeu.major,
				minor: aeu.minor,
				span: chain[mainKey].span,
				lo: formulaRange[0],
				hi: formulaRange[1]
			}),
			assumption: aeu.status === 'varsayım' ? m.sunum_s4_assumption() : undefined
		},
		{
			figure: 'cycle-ref',
			numeral: String(cycleRef.length),
			nav: m.sunum_s5_nav({ n: ref.N }),
			title: m.sunum_s5_title({ n: ref.N }),
			text: m.sunum_s5_text({ length: cycleRef.length, total: tonnetz[refKey].triangles })
		},
		{
			figure: 'cycle-main',
			numeral: String(cycleMain.length),
			nav: m.sunum_s6_nav({ n: main.N }),
			title: m.sunum_s6_title({ n: main.N }),
			text: m.sunum_s6_text({
				length: cycleMain.length,
				n: main.N,
				d: shift
			})
		},
		{
			figure: 'heat',
			numeral: String(diam),
			nav: m.sunum_s7_nav(),
			title: m.sunum_s7_title({ diameter: diam }),
			text: m.sunum_s7_text({ diameter: diam })
		},
		{
			figure: 'makams',
			numeral: String(makamList.length),
			nav: m.sunum_s8_nav(),
			title: m.sunum_s8_title(),
			text: bare ? m.sunum_s8_text({ a: rich.name, chords: count(rich), b: bare.name }) : undefined,
			assumption: makams.status === 'varsayım' ? m.sunum_s8_assumption() : undefined
		},
		{
			figure: 'results',
			numeral: String(main.N),
			nav: m.sunum_s9_nav(),
			title: m.sunum_s9_title()
		}
	]);

	const results = $derived([
		{ numeral: aeu.total, text: m.sunum_s9_a({ n: aeu.length, total: aeu.total }) },
		{ numeral: cycleMain.length, text: m.sunum_s9_b({ n: main.N, length: cycleMain.length }) },
		{ numeral: diam, text: m.sunum_s9_c({ diameter: diam }) },
		{
			numeral: makams.shape_classes.length,
			text: m.sunum_s9_d({ count: makamList.length, shapes: makams.shape_classes.length })
		}
	]);

	let index = $state(0);
	const step = $derived(steps[index]);

	// Adım içi animasyon: çevrimde uğranan akor sayısı ya da torusun sarılma oranı.
	let visited = $state(1);
	let wrap = $state(0);
	let reduced = false;
	const TORUS_MS = 7000;
	const CYCLE_MS = 9000;
	const STEP_MS = 700;

	const cycleOf = (f: Figure) =>
		f === 'cycle-ref'
			? { t: ref, d: cycleRef }
			: f === 'cycle-main'
				? { t: main, d: cycleMain }
				: null;
	const cycle = $derived(cycleOf(step.figure));
	const cycleMark = $derived.by(() => {
		if (!cycle) return (): Mark => 'off';
		const chords = cycle.d.chords as Chord[];
		const seen = new Set(chords.slice(0, visited).map(chordKey));
		const focus = chordKey(chords[Math.min(visited, chords.length) - 1]);
		return (c: Chord): Mark => {
			const key = chordKey(c);
			return key === focus ? 'focus' : seen.has(key) ? 'on' : 'off';
		};
	});

	$effect(() => {
		const figure = step.figure;
		const current = cycleOf(figure);
		if (figure !== 'torus' && !current) return;
		const length = current?.d.length ?? 1;
		if (reduced) {
			wrap = 1;
			visited = length;
			return;
		}
		wrap = 0;
		visited = 1;
		// Uzun çevrim CYCLE_MS içinde biter. Kısa çevrimde adım başına en çok STEP_MS beklenir.
		const interval = Math.min(CYCLE_MS / length, STEP_MS);
		const begin = performance.now();
		let frame = requestAnimationFrame(function tick(now) {
			// Kare zamanı başlangıçtan önce olabilir. Negatif süre adım sayısını bozmasın.
			const elapsed = Math.max(0, now - begin);
			if (current) visited = Math.min(length, 1 + Math.floor(elapsed / interval));
			else wrap = Math.min(1, elapsed / TORUS_MS);
			if (current ? visited < length : wrap < 1) frame = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(frame);
	});

	let fullscreen = $state(false);

	onMount(() => {
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const sync = () => (fullscreen = document.fullscreenElement !== null);
		document.addEventListener('fullscreenchange', sync);
		return () => document.removeEventListener('fullscreenchange', sync);
	});

	const go = (i: number) => (index = Math.max(0, Math.min(steps.length - 1, i)));

	function toggleFullscreen() {
		if (document.fullscreenElement) void document.exitFullscreen();
		else void document.documentElement.requestFullscreen?.();
	}

	function keydown(event: KeyboardEvent) {
		if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target as HTMLElement | null;
		const onControl = !!target?.closest(
			'button, a, input, select, [role="application"], [tabindex="0"]'
		);
		const actions: Record<string, () => void> = {
			ArrowRight: () => go(index + 1),
			PageDown: () => go(index + 1),
			ArrowLeft: () => go(index - 1),
			PageUp: () => go(index - 1),
			Home: () => go(0),
			End: () => go(steps.length - 1),
			f: toggleFullscreen,
			F: toggleFullscreen
		};
		// Boşluk, odaktaki düğmeyi çalıştırıyorsa adım atlatmaz.
		if (!onControl) actions[' '] = () => go(index + 1);
		const action = actions[event.key];
		if (!action) return;
		event.preventDefault();
		action();
	}
</script>

<svelte:window onkeydown={keydown} />

<Seo title={m.sunum_title()} description={m.sunum_description()} />

<div class="flex h-dvh flex-col bg-base-100 text-base-content">
	<main
		class="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-1"
	>
		<section
			aria-live="polite"
			class="flex flex-col justify-center gap-4 border-b-[1.5px] border-base-content p-6 lg:gap-6 lg:border-r-[1.5px] lg:border-b-0 lg:p-12"
		>
			<p
				class="font-display text-7xl leading-none font-bold text-primary tabular-nums lg:text-9xl"
				aria-hidden="true"
			>
				{step.numeral}
			</p>
			<h1 class="font-display text-3xl leading-tight font-semibold text-balance lg:text-5xl">
				{step.title}
			</h1>
			{#if step.text}
				<p class="max-w-prose text-lg leading-relaxed text-base-content/80 lg:text-2xl">
					{step.text}
				</p>
			{/if}
			{#if step.assumption}
				<p class="flex items-start gap-3 text-base lg:text-lg">
					<span class="mt-1 badge shrink-0 badge-warning">{m.assumption_badge()}</span>
					<span>{step.assumption}</span>
				</p>
			{/if}
			{#if step.candidate}
				<p class="flex items-start gap-3 text-base lg:text-lg">
					<span class="mt-1 badge shrink-0 badge-warning">{m.cevrimler_theorem_badge()}</span>
					<span>{step.candidate}</span>
				</p>
			{/if}
			{#if cycle}
				<div class="flex flex-col gap-2">
					<p class="font-display text-2xl font-semibold tabular-nums">
						{m.sunum_cycle_step({ k: visited, length: cycle.d.length })}
					</p>
					<progress class="progress h-3 rounded-none" value={visited} max={cycle.d.length}
					></progress>
				</div>
			{/if}
		</section>

		<section
			class="flex min-h-0 min-w-0 flex-col items-stretch justify-center gap-4 bg-base-200 p-4 lg:p-8"
		>
			{#if step.figure === 'lattice'}
				<Lattice t={main} domain class="max-h-full" />
			{:else if step.figure === 'plr'}
				<Lattice
					t={main}
					cols={9}
					rows={5}
					chordMark={plrMark}
					chordLabel={plrLabel}
					class="max-h-[calc(100%-3rem)]"
				/>
				<Legend />
			{:else if step.figure === 'torus'}
				<div
					class="mx-auto aspect-[4/3] max-h-full w-full max-w-[calc((100dvh-10rem)*4/3)] border-[1.5px] border-base-content bg-base-100"
				>
					<Torus t={main} progress={wrap} label={m.sunum_s3_title()} class="size-full" />
				</div>
			{:else if step.figure === 'aeu'}
				<Lattice
					t={main}
					cols={13}
					rows={8}
					nodeMark={(p) => (aeuPitches.has(p) ? 'on' : 'faint')}
					chordMark={(c) => (aeuChords.has(chordKey(c)) ? 'on' : 'off')}
					class="max-h-[calc(100%-3rem)]"
				/>
				<Legend />
			{:else if cycle}
				<Lattice t={cycle.t} chordMark={cycleMark} domain class="max-h-[calc(100%-3rem)]" />
				<Legend />
			{:else if step.figure === 'heat'}
				<Lattice
					t={main}
					nodeMark={(p) => (p === 0 ? 'focus' : 'off')}
					nodeHeat={(p) => heatFor(dist[p] / diam)}
					nodeLabel={(p) => String(dist[p])}
					domain
					class="max-h-full"
				/>
			{:else if step.figure === 'makams'}
				<div class="flex flex-col gap-4">
					{#each makamFigures as f (f.name)}
						<figure class="flex min-w-0 flex-col gap-2">
							<figcaption class="font-display text-2xl font-semibold">
								{m.sunum_figure_makam({ name: f.name })}
							</figcaption>
							<Lattice
								t={main}
								cols={11}
								rows={4}
								nodeMark={f.nodeMark}
								chordMark={f.chordMark}
								class="max-h-[30dvh]"
							/>
						</figure>
					{/each}
				</div>
				<Legend />
			{:else}
				<ul
					class="flex flex-col divide-y-[1.5px] divide-base-content border-y-[1.5px] border-base-content"
				>
					{#each results as r (r.text)}
						<li
							class="grid grid-cols-[6rem_1fr] items-baseline gap-6 py-5 lg:grid-cols-[10rem_1fr]"
						>
							<span class="text-right font-display text-5xl font-bold tabular-nums lg:text-7xl">
								{r.numeral}
							</span>
							<span class="text-xl lg:text-3xl">{r.text}</span>
						</li>
					{/each}
				</ul>
				<a href={href('/')} class="btn self-start">{m.sunum_s9_open()}</a>
			{/if}
		</section>
	</main>

	<footer
		class="flex flex-wrap items-center gap-x-4 gap-y-2 border-t-[1.5px] border-base-content px-4 py-2"
	>
		<div class="join">
			<button
				class="btn join-item btn-sm"
				onclick={() => go(index - 1)}
				disabled={index === 0}
				aria-label={m.sunum_prev()}
			>
				<ChevronLeft class="size-4" aria-hidden="true" />
			</button>
			<button
				class="btn join-item btn-primary btn-sm"
				onclick={() => go(index + 1)}
				disabled={index === steps.length - 1}
				aria-label={m.sunum_next()}
			>
				<ChevronRight class="size-4" aria-hidden="true" />
			</button>
		</div>

		<nav aria-label={m.sunum_steps_label()} class="max-w-full overflow-x-auto">
			<div class="join">
				{#each steps as s, i (i)}
					<button
						class={['btn join-item btn-sm', i === index && 'btn-active']}
						aria-current={i === index ? 'step' : undefined}
						aria-label={m.sunum_go({ n: i + 1, title: s.title })}
						onclick={() => go(i)}
					>
						<span class="tabular-nums">{i + 1}</span>
						<span class="hidden xl:inline">{s.nav}</span>
					</button>
				{/each}
			</div>
		</nav>

		<p class="text-sm tabular-nums">
			{m.sunum_progress({ current: index + 1, total: steps.length })}
		</p>
		<p class="hidden text-sm text-base-content/70 2xl:block">{m.sunum_keys()}</p>

		<div class="ms-auto flex items-center gap-1">
			<button class="btn btn-ghost btn-sm" onclick={toggleFullscreen}>
				{#if fullscreen}
					<Minimize class="size-4" aria-hidden="true" />{m.sunum_fullscreen_exit()}
				{:else}
					<Maximize class="size-4" aria-hidden="true" />{m.sunum_fullscreen()}
				{/if}
			</button>
			<a href={href('/')} class="btn btn-ghost btn-sm">
				<X class="size-4" aria-hidden="true" />{m.sunum_exit()}
			</a>
		</div>
	</footer>
</div>

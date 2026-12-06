<script lang="ts">
	// Kafesin torusa sarılışı: 12 ve 53 bölünme yan yana (brif 8.3).
	import { onMount } from 'svelte';
	import ImageIcon from '@lucide/svelte/icons/image';
	import Move3d from '@lucide/svelte/icons/move-3d';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import SkipBack from '@lucide/svelte/icons/skip-back';
	import { m } from '#lib/paraglide/messages.js';
	import ExplorerPage from '#lib/components/ExplorerPage.svelte';
	import Legend from '#lib/components/Legend.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import Torus from '#lib/components/Torus.svelte';
	import { tonnetz, type TetKey } from '#lib/data.js';
	import { downloadCanvasPng } from '#lib/export.js';
	import { pages } from '#lib/nav.js';
	import { Tonnetz } from '#lib/tonnetz/index.js';

	const keys: TetKey[] = ['12', '53'];
	const figures = keys.map((key) => {
		const d = tonnetz[key];
		const t = new Tonnetz(d.N, d.a, d.b);
		return {
			key,
			d,
			t,
			major: t.chords.filter((c) => c.kind === 'M').length,
			minor: t.chords.filter((c) => c.kind === 'm').length
		};
	});
	const [small, large] = figures;
	const figure = pages.find((p) => p.id === '/torus')!.figure;

	const DURATION = 9000; // tam sarılma süresi (ms)
	let progress = $state(0);
	let playing = $state(false);
	let canvases = $state<Record<string, HTMLCanvasElement | undefined>>({});
	let views = $state<Record<string, Torus | undefined>>({});

	const stages = [
		{ at: 0, label: () => m.torus_stage_flat() },
		{ at: 0.5, label: () => m.torus_stage_tube() },
		{ at: 1, label: () => m.torus_stage_torus() }
	];
	const stage = $derived(stages.findLast((s) => progress >= s.at) ?? stages[0]);
	const percent = $derived(Math.floor(progress * 100 + 1e-9));

	// Hareket azaltma tercihi açıksa animasyon kendiliğinden başlamaz. Bitmiş torus gösterilir.
	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) progress = 1;
		else playing = true;
	});

	$effect(() => {
		if (!playing) return;
		let last = performance.now();
		let frame = requestAnimationFrame(function tick(now) {
			progress = Math.min(1, progress + (now - last) / DURATION);
			last = now;
			if (progress >= 1) playing = false;
			else frame = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(frame);
	});

	function toggle() {
		if (!playing && progress >= 1) progress = 0;
		playing = !playing;
	}

	function reset() {
		playing = false;
		progress = 0;
		for (const view of Object.values(views)) view?.resetView();
	}
</script>

<Seo
	title={m.torus_title()}
	description={m.torus_description({ small: small.d.N, large: large.d.N })}
/>

<ExplorerPage notebook="01-kurulum-ve-torus" {figure} title={m.torus_title()} lede={m.torus_lede()}>
	{#snippet rail()}
		<div class="flex flex-col gap-3">
			<ul class="steps w-full" aria-label={m.torus_stages_label()}>
				{#each stages as s (s.at)}
					{@const reached = progress >= s.at}
					<li
						class={['step font-display font-semibold', reached && 'step-primary']}
						data-content={reached ? '✓' : ''}
						aria-current={s === stage ? 'step' : undefined}
					>
						{s.label()}
					</li>
				{/each}
			</ul>

			<div class="flex flex-col gap-2">
				<div class="flex items-baseline justify-between gap-3">
					<label for="torus-wrap" class="font-display text-lg font-semibold">
						{m.torus_wrap_label()}
					</label>
					<output for="torus-wrap" class="font-display text-2xl font-bold tabular-nums">
						{m.torus_wrap_value({ percent })}
					</output>
				</div>
				<input
					id="torus-wrap"
					type="range"
					min="0"
					max="1"
					step="0.005"
					bind:value={progress}
					oninput={() => (playing = false)}
					aria-valuetext="{m.torus_wrap_value({ percent })}, {stage.label()}"
					class="range w-full range-primary"
				/>
				<p class="text-sm text-base-content/80">{m.torus_stage_now({ stage: stage.label() })}</p>
			</div>

			<div class="join" role="group" aria-label={m.torus_controls_label()}>
				<button class="btn join-item btn-primary" onclick={toggle} aria-pressed={playing}>
					{#if playing}
						<Pause class="size-5" aria-hidden="true" />
						{m.torus_pause()}
					{:else}
						<Play class="size-5" aria-hidden="true" />
						{m.torus_play()}
					{/if}
				</button>
				<button class="btn join-item" onclick={reset}>
					<SkipBack class="size-5" aria-hidden="true" />
					{m.torus_reset()}
				</button>
			</div>
		</div>

		<div class="flex flex-col gap-3 border-t-[1.5px] border-base-content pt-5">
			<p class="flex items-start gap-2">
				<Move3d class="mt-0.5 size-5 shrink-0" aria-hidden="true" />
				{m.torus_rotate_hint()}
			</p>
			<ul class="flex flex-col gap-2 text-sm" aria-label={m.torus_keys_label()}>
				<li class="flex flex-wrap items-center gap-1.5">
					<kbd class="kbd kbd-sm">←</kbd>
					<kbd class="kbd kbd-sm">↑</kbd>
					<kbd class="kbd kbd-sm">↓</kbd>
					<kbd class="kbd kbd-sm">→</kbd>
					<span class="ml-1">{m.torus_keys_rotate()}</span>
				</li>
				<li class="flex flex-wrap items-center gap-1.5">
					<kbd class="kbd kbd-sm">Home</kbd>
					<span class="ml-1">{m.torus_keys_reset()}</span>
				</li>
			</ul>
		</div>

		<div class="flex flex-col gap-3 border-t-[1.5px] border-base-content pt-5 text-base-content/80">
			<p>{m.torus_repeat_note()}</p>
			<p>{m.torus_scale_note()}</p>
			<Legend />
		</div>
	{/snippet}

	<div class="grid items-start gap-x-6 gap-y-10 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
		{#each figures as f (f.key)}
			<figure class="flex min-w-0 flex-col gap-3">
				<div class="flex flex-wrap items-end justify-between gap-3 px-1">
					<h2 class="flex items-baseline gap-3 font-display">
						<span class="text-5xl leading-none font-bold tabular-nums">{f.d.N}</span>
						<span class="text-xl font-semibold">{m.torus_figure_heading()}</span>
					</h2>
					<button
						class="btn btn-sm"
						disabled={!canvases[f.key]}
						aria-label={m.torus_download({ n: f.d.N })}
						onclick={() => {
							const canvas = canvases[f.key];
							if (canvas) downloadCanvasPng(canvas, `tonnetz-${f.d.N}-torus`);
						}}
					>
						<ImageIcon class="size-4" aria-hidden="true" />
						{m.export_png()}
					</button>
				</div>

				<div class="border-[1.5px] border-base-content bg-base-100">
					<Torus
						t={f.t}
						{progress}
						label={m.torus_figure_label({ n: f.d.N })}
						bind:canvas={canvases[f.key]}
						bind:this={views[f.key]}
						class="aspect-square sm:aspect-[4/3]"
					/>
				</div>

				<figcaption class="flex flex-col gap-3 px-1">
					<p class="font-display text-xl font-semibold tabular-nums 2xl:text-2xl">
						{m.torus_euler({
							nodes: f.d.nodes,
							edges: f.d.edges,
							triangles: f.d.triangles,
							euler: f.d.euler
						})}
					</p>
					<dl class="grid grid-cols-3 gap-3 border-y-[1.5px] border-base-content/30 py-2">
						{#each [[m.torus_count_nodes(), f.d.nodes], [m.torus_count_edges(), f.d.edges], [m.torus_count_triangles(), f.d.triangles]] as [name, value] (name)}
							<div class="flex flex-col">
								<dt class="text-sm text-base-content/80">{name}</dt>
								<dd class="font-display text-2xl font-semibold tabular-nums">{value}</dd>
							</div>
						{/each}
					</dl>
					<p class="max-w-prose leading-relaxed">
						{m.torus_figure_text({
							nodes: f.d.nodes,
							edges: f.d.edges,
							triangles: f.d.triangles,
							major: f.major,
							minor: f.minor
						})}
						{m.torus_euler_note({ euler: f.d.euler })}
					</p>
				</figcaption>
			</figure>
		{/each}
	</div>
</ExplorerPage>

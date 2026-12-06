<script lang="ts">
	// Tek bir kafeste çevrimin o andaki durumu: uğranan akorlar, şimdiki akor, sayaç ve dışa aktarım.
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import Route from '@lucide/svelte/icons/route';
	import { m } from '#lib/paraglide/messages.js';
	import ExportButtons from '#lib/components/ExportButtons.svelte';
	import Lattice, { type Mark } from '#lib/components/Lattice.svelte';
	import { chordKey, type Chord, type Tonnetz, type Word } from '#lib/tonnetz/index.js';

	type Props = {
		t: Tonnetz;
		word: Word;
		/** Ortak adım sayacı: 0 başlangıç akorudur. */
		step: number;
		/** Çevrim uzunluğu (data/cycles.json). */
		length: number;
		/** Seçilen çevrim için sonuç cümlesi. */
		result: string;
	};

	let { t, word, step, length, result }: Props = $props();

	let svg = $state<SVGSVGElement>();

	const chords = $derived(t.cycle(word));
	const closed = $derived(step >= length);
	const visited = $derived(Math.min(step + 1, length));
	const current = $derived(chords[closed ? 0 : step]);
	const visitedKeys = $derived(new Set(chords.slice(0, visited).map(chordKey)));
	const letter = $derived(step > 0 && !closed ? word[(step - 1) % word.length] : null);

	const chordName = (c: Chord) =>
		c.kind === 'M' ? m.chord_major({ root: c.root }) : m.chord_minor({ root: c.root });

	const chordMark = $derived.by(() => {
		const keys = visitedKeys;
		const focus = chordKey(current);
		return (c: Chord): Mark => {
			const key = chordKey(c);
			return key === focus ? 'focus' : keys.has(key) ? 'on' : 'off';
		};
	});
</script>

<figure class="flex min-w-0 flex-col gap-3">
	<figcaption class="flex flex-col gap-2 px-2">
		<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
			<h2 class="font-display text-2xl font-semibold">{m.cevrimler_panel_title({ n: t.N })}</h2>
			<p class="font-display text-2xl font-semibold tabular-nums">
				{m.cevrimler_panel_count({ k: visited, length })}
			</p>
		</div>
		<progress
			class="progress h-3 rounded-none"
			value={visited}
			max={length}
			aria-label={m.cevrimler_panel_progress({ n: t.N })}
		></progress>
		<div
			class="flex min-h-14 flex-wrap items-start justify-between gap-x-4 gap-y-1"
			aria-live="polite"
		>
			<div class="flex flex-col">
				<span class="font-semibold">
					{m.cevrimler_panel_current({ chord: chordName(current) })}
				</span>
				<span class="text-sm text-base-content/80">
					{#if closed}
						{m.cevrimler_panel_closed_note({ chord: chordName(chords[0]) })}
					{:else if letter}
						{m.cevrimler_panel_applied({ letter })}
					{:else}
						{m.cevrimler_panel_start()}
					{/if}
				</span>
			</div>
			{#if closed}
				<span class="badge rounded-none badge-neutral">
					<CircleCheck class="size-4" aria-hidden="true" />
					{m.cevrimler_panel_closed()}
				</span>
			{:else}
				<span class="badge rounded-none badge-outline">
					<Route class="size-4" aria-hidden="true" />
					{m.cevrimler_panel_running()}
				</span>
			{/if}
		</div>
	</figcaption>
	<Lattice {t} {chordMark} domain bind:svg />
	<div class="flex flex-wrap items-start justify-between gap-3 px-2">
		<p class="max-w-prose flex-1 basis-64 text-lg leading-relaxed font-semibold">{result}</p>
		<ExportButtons {svg} name="tonnetz-{t.N}-{word.toLowerCase()}" />
	</div>
</figure>

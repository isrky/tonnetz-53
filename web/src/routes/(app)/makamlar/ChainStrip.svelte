<script lang="ts">
	// Dizinin beşli zincirindeki yeri: yan yana kareler, her kare bir beşli adımıdır.
	// Dolu kare dizinin perdesidir (içinde perde numarası). Karar kalın çerçevelidir.
	// Renk tek başına anlam taşımaz: dolu ve boş kareler ayrıca etiketle ayrılır.
	import type { Tonnetz } from '#lib/tonnetz/index.js';

	type Props = {
		t: Tonnetz;
		/** Yayın ilk karesinin zincir konumu. */
		start: number;
		/** Yayın uzunluğu (veriden). */
		length: number;
		/** Şeridin toplam kare sayısı. Bütün makamlar aynı ölçekte çizilsin diye sabit tutulur. */
		cells: number;
		pitches: number[];
		tonic: number;
		label: string;
	};

	let { t, start, length, cells, pitches, tonic, label }: Props = $props();

	const S = 44;
	const PAD = 4;
	const inScale = $derived(new Set(pitches));
	const squares = $derived(
		t.chain(length, start).map((pitch, i) => ({ pitch, x: PAD + i * S, on: inScale.has(pitch) }))
	);
</script>

<svg
	viewBox="0 0 {cells * S + 2 * PAD} {S + 2 * PAD}"
	role="img"
	aria-label={label}
	class="h-auto w-full"
>
	<line
		x1={PAD}
		y1={PAD + S / 2}
		x2={PAD + cells * S}
		y2={PAD + S / 2}
		class="stroke-base-content/25 stroke-2 [stroke-dasharray:4_6]"
	/>
	{#each squares as sq (sq.x)}
		<rect
			x={sq.x + 2}
			y={PAD + 2}
			width={S - 4}
			height={S - 4}
			class={[
				!sq.on && 'fill-base-100 stroke-base-content/40 stroke-2',
				sq.on && sq.pitch !== tonic && 'fill-base-content stroke-base-content stroke-2',
				sq.on && sq.pitch === tonic && 'fill-accent stroke-base-content stroke-[5]'
			]}
		/>
		{#if sq.on}
			<text
				x={sq.x + S / 2}
				y={PAD + S / 2}
				text-anchor="middle"
				dominant-baseline="central"
				class={[
					'font-display text-[22px] font-semibold tabular-nums',
					sq.pitch === tonic ? 'fill-accent-content' : 'fill-base-100'
				]}
			>
				{sq.pitch}
			</text>
		{/if}
	{/each}
</svg>

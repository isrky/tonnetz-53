<script lang="ts" module>
	export type StripExample = {
		kind: 'M' | 'm';
		/** Akorun yayıldığı ardışık konumlar (şerit sırası). */
		reach: number[];
		/** Akorun üç sesinin konumları. */
		cells: number[];
	};
</script>

<script lang="ts">
	// Beşli zinciri koordinatı: perdeler beşli sırasıyla tek sıra hücre olarak çizilir.
	// Majör örnek üstte (yukarı bakan, düz dolu), minör örnek altta (aşağı bakan, çizgili).
	type Props = {
		/** Perdeler, zincir sırasıyla. */
		order: number[];
		/** Zincir konumu seçili mi? */
		selected: (position: number) => boolean;
		examples: StripExample[];
		label: string;
		/** Şeridin bölündüğü satır sayısı (dar ekranlar için). */
		rows?: number;
		svg?: SVGSVGElement;
		class?: string;
	};

	let {
		order,
		selected,
		examples,
		label,
		rows = 1,
		svg = $bindable(),
		class: className = ''
	}: Props = $props();

	const uid = $props.id();
	const W = 30; // hücre genişliği
	const H = 40; // hücre yüksekliği
	const BAND = 30; // örnek işaretleri için üst ve alt şerit
	const PAD = 3;

	const ROW = H + 2 * BAND;

	const perRow = $derived(Math.ceil(order.length / Math.max(1, rows)));
	const rowCount = $derived(Math.ceil(order.length / perRow));
	const viewBox = $derived(`${-PAD} ${-PAD} ${perRow * W + 2 * PAD} ${rowCount * ROW + 2 * PAD}`);

	/** Hücrenin sol kenarı ve bulunduğu satırın üst kenarı. */
	const cellX = (position: number) => (position % perRow) * W;
	const rowY = (position: number) => Math.floor(position / perRow) * ROW;

	const triangle = (position: number, up: boolean) => {
		const cx = cellX(position) + W / 2;
		const top = rowY(position) + (up ? 2 : BAND + H + 10);
		return up
			? `${cx},${top} ${cx + 10},${top + 18} ${cx - 10},${top + 18}`
			: `${cx - 10},${top} ${cx + 10},${top} ${cx},${top + 18}`;
	};
</script>

<svg bind:this={svg} {viewBox} role="img" aria-label={label} class="h-auto w-full {className}">
	<defs>
		<pattern
			id="{uid}-hatch"
			width="5"
			height="5"
			patternUnits="userSpaceOnUse"
			patternTransform="rotate(45)"
		>
			<line x1="0" y1="0" x2="0" y2="5" class="stroke-secondary stroke-[3.5]" />
		</pattern>
	</defs>

	{#each order as pitch, position (position)}
		{@const on = selected(position)}
		<rect
			x={cellX(position)}
			y={rowY(position) + BAND}
			width={W}
			height={H}
			class={on
				? 'fill-base-content stroke-base-100 stroke-[1.5]'
				: 'fill-base-100 stroke-base-content/25 stroke-[1.5]'}
		/>
		<text
			x={cellX(position) + W / 2}
			y={rowY(position) + BAND + H / 2}
			text-anchor="middle"
			dominant-baseline="central"
			class={[
				'font-display text-[17px] font-semibold tabular-nums',
				on ? 'fill-base-100' : 'fill-base-content/55'
			]}
		>
			{pitch}
		</text>
	{/each}

	{#each examples as example (example.kind)}
		{@const up = example.kind === 'M'}
		{@const y = up ? BAND - 5 : BAND + H + 5}
		{#each example.reach as position (position)}
			<line
				x1={cellX(position) + 1}
				x2={cellX(position) + W - 1}
				y1={rowY(position) + y}
				y2={rowY(position) + y}
				class={['stroke-[4]', up ? 'stroke-primary' : 'stroke-secondary [stroke-dasharray:5_3]']}
			/>
		{/each}
		{#each example.cells as position (position)}
			<polygon
				points={triangle(position, up)}
				fill={up ? undefined : `url(#${uid}-hatch)`}
				class={['stroke-base-content/60 stroke-1', up && 'fill-primary']}
			/>
		{/each}
	{/each}
</svg>

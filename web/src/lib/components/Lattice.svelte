<script lang="ts" module>
	/** off: yalnız çizgi. on: dolu. focus: dolu ve kalın çerçeve. faint: soluk. */
	export type Mark = 'off' | 'on' | 'focus' | 'faint';

	/**
	 * 0 ile 1 arası bir oranı düğüm ısısına çevirir. Etiket rengi 0,5 eşiğinde değişir ve
	 * eşiğin hemen üstünde sayı ile zemin arasındaki karşıtlık düşer. Bu yüzden eşiğin
	 * üstündeki oranlar koyu yarıya sıkıştırılır. Sıra korunur.
	 */
	export const HEAT_FLIP = 0.5;
	const HEAT_DARK_FLOOR = 0.75;
	export const heatFor = (ratio: number) =>
		ratio <= HEAT_FLIP
			? ratio
			: HEAT_DARK_FLOOR + ((ratio - HEAT_FLIP) / (1 - HEAT_FLIP)) * (1 - HEAT_DARK_FLOOR);
</script>

<script lang="ts">
	// Düzlem Tonnetz kafesi (SVG). Her N için çalışır.
	// Majör üçgenler yukarı bakar ve düz doludur. Minör üçgenler aşağı bakar ve çizgilidir.
	// Böylece renk tek başına anlam taşımaz (brif 8.2).
	import { m } from '#lib/paraglide/messages.js';
	import { chordKey, latticeXY, type Chord, type Tonnetz } from '#lib/tonnetz/index.js';

	type Props = {
		t: Tonnetz;
		/** Pencere genişliği ve yüksekliği (kafes birimi). Verilmezse temel paralelkenara sığdırılır. */
		cols?: number;
		rows?: number;
		chordMark?: (c: Chord) => Mark;
		nodeMark?: (pitch: number) => Mark;
		/** 0 ile 1 arası değer verirse düğüm ısı haritası olarak boyanır. */
		nodeHeat?: (pitch: number) => number | null;
		nodeLabel?: (pitch: number) => string;
		chordLabel?: (c: Chord) => string | null;
		/** Torusun temel paralelkenarını çizer. */
		domain?: boolean;
		onchord?: (c: Chord) => void;
		/** onchord verildiğinde hangi üçgenlerin tıklanabilir olduğu. Varsayılan: hepsi. */
		chordInteractive?: (c: Chord) => boolean;
		/** Düğümün erişilebilir adı. Verilmezse nodeLabel kullanılır. */
		nodeName?: (pitch: number) => string;
		onnode?: (pitch: number) => void;
		/** Dışa aktarım için SVG öğesi. */
		svg?: SVGSVGElement;
		class?: string;
	};

	let {
		t,
		cols,
		rows,
		chordMark = () => 'off',
		nodeMark = () => 'off',
		nodeHeat,
		nodeLabel = (p) => String(p),
		chordLabel,
		domain = false,
		onchord,
		chordInteractive = () => true,
		nodeName,
		onnode,
		svg = $bindable(),
		class: className = ''
	}: Props = $props();

	const uid = $props.id();
	const U = 100; // bir kafes biriminin SVG uzunluğu
	const H = Math.sqrt(3) / 2;

	const basis = $derived(t.kernelBasis());

	// Pencere: [x0, x1] x [y0, y1], kafes birimi cinsinden.
	const win = $derived.by(() => {
		if (cols && rows) {
			return { x0: -cols / 2, x1: cols / 2, y0: (-rows * H) / 2, y1: (rows * H) / 2 };
		}
		const [v1, v2] = basis;
		const corners = [[0, 0], v1, [v1[0] + v2[0], v1[1] + v2[1]], v2].map(([i, j]) =>
			latticeXY(i, j)
		);
		const xs = corners.map((c) => c[0]);
		const ys = corners.map((c) => c[1]);
		return {
			x0: Math.min(...xs) - 1,
			x1: Math.max(...xs) + 1,
			y0: Math.min(...ys) - 1,
			y1: Math.max(...ys) + 1
		};
	});

	const inside = (x: number, y: number, pad = 0.01) =>
		x >= win.x0 - pad && x <= win.x1 + pad && y >= win.y0 - pad && y <= win.y1 + pad;

	type Tri = { chord: Chord; key: string; points: string; cx: number; cy: number; first: boolean };
	type Node = { pitch: number; x: number; y: number; first: boolean };

	const geometry = $derived.by(() => {
		const jMin = Math.floor(-win.y1 / H) - 1;
		const jMax = Math.ceil(-win.y0 / H) + 1;
		const nodes: Node[] = [];
		const tris: Tri[] = [];
		const seenNodes: Record<number, true> = {};
		const seenChords: Record<string, true> = {};
		for (let j = jMax; j >= jMin; j--) {
			const iMin = Math.floor(win.x0 - j / 2) - 1;
			const iMax = Math.ceil(win.x1 - j / 2) + 1;
			for (let i = iMin; i <= iMax; i++) {
				const [x, y] = latticeXY(i, j);
				const pitch = t.pitchAt(i, j);
				if (inside(x, y)) {
					nodes.push({ pitch, x: x * U, y: y * U, first: !seenNodes[pitch] });
					seenNodes[pitch] = true;
				}
				const corners: [Chord, [number, number][]][] = [
					[{ kind: 'M', root: pitch }, [latticeXY(i, j), latticeXY(i + 1, j), latticeXY(i, j + 1)]],
					[
						{ kind: 'm', root: pitch },
						[latticeXY(i, j), latticeXY(i + 1, j), latticeXY(i + 1, j - 1)]
					]
				];
				for (const [chord, pts] of corners) {
					if (!pts.every(([px, py]) => inside(px, py))) continue;
					const key = chordKey(chord);
					tris.push({
						chord,
						key,
						points: pts.map(([px, py]) => `${px * U},${py * U}`).join(' '),
						cx: ((pts[0][0] + pts[1][0] + pts[2][0]) / 3) * U,
						cy: ((pts[0][1] + pts[1][1] + pts[2][1]) / 3) * U,
						first: !seenChords[key]
					});
					seenChords[key] = true;
				}
			}
		}
		return { nodes, tris };
	});

	const domainPoints = $derived.by(() => {
		const [v1, v2] = basis;
		return [[0, 0], v1, [v1[0] + v2[0], v1[1] + v2[1]], v2]
			.map(([i, j]) => latticeXY(i, j))
			.map(([x, y]) => `${x * U},${y * U}`)
			.join(' ');
	});

	const pad = 0.45;
	const viewBox = $derived(
		`${(win.x0 - pad) * U} ${(win.y0 - pad) * U} ${(win.x1 - win.x0 + 2 * pad) * U} ${(win.y1 - win.y0 + 2 * pad) * U}`
	);

	const chordName = (c: Chord) =>
		c.kind === 'M' ? m.chord_major({ root: c.root }) : m.chord_minor({ root: c.root });

	function key(event: KeyboardEvent, action: () => void) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			action();
		}
	}
</script>

<svg
	bind:this={svg}
	{viewBox}
	role="group"
	aria-label={m.lattice_label({ n: t.N })}
	class="h-auto w-full [user-select:none] {className}"
>
	<defs>
		<pattern
			id="{uid}-hatch"
			width="10"
			height="10"
			patternUnits="userSpaceOnUse"
			patternTransform="rotate(45)"
		>
			<line x1="0" y1="0" x2="0" y2="10" class="stroke-secondary stroke-[7]" />
		</pattern>
		<pattern
			id="{uid}-hatch-faint"
			width="10"
			height="10"
			patternUnits="userSpaceOnUse"
			patternTransform="rotate(45)"
		>
			<line x1="0" y1="0" x2="0" y2="10" class="stroke-secondary/35 stroke-[4]" />
		</pattern>
	</defs>

	{#each geometry.tris as tri (tri.points)}
		{@const mark = chordMark(tri.chord)}
		{@const major = tri.chord.kind === 'M'}
		{@const label = chordLabel?.(tri.chord)}
		<g>
			{#if onchord && chordInteractive(tri.chord)}
				<polygon
					points={tri.points}
					role="button"
					tabindex={tri.first ? 0 : -1}
					aria-label={chordName(tri.chord)}
					aria-pressed={mark === 'on' || mark === 'focus'}
					onclick={() => onchord(tri.chord)}
					onkeydown={(e) => key(e, () => onchord(tri.chord))}
					fill={major || mark === 'off'
						? undefined
						: `url(#${uid}-hatch${mark === 'faint' ? '-faint' : ''})`}
					class={[
						'cursor-pointer outline-none [stroke-linejoin:round] focus-visible:stroke-accent focus-visible:stroke-[8]',
						mark === 'off' && 'fill-base-100 stroke-base-content/20 stroke-2 hover:fill-base-300',
						mark === 'on' && 'stroke-base-content/60 stroke-2',
						mark === 'focus' && 'stroke-base-content stroke-[7]',
						mark === 'faint' && 'stroke-base-content/20 stroke-2',
						major && mark === 'faint' && 'fill-primary/25',
						major && (mark === 'on' || mark === 'focus') && 'fill-primary'
					]}
				/>
			{:else}
				<polygon
					points={tri.points}
					fill={major || mark === 'off'
						? undefined
						: `url(#${uid}-hatch${mark === 'faint' ? '-faint' : ''})`}
					class={[
						'[stroke-linejoin:round]',
						mark === 'off' && 'fill-base-100 stroke-base-content/20 stroke-2',
						mark === 'on' && 'stroke-base-content/60 stroke-2',
						mark === 'focus' && 'stroke-base-content stroke-[7]',
						mark === 'faint' && 'stroke-base-content/20 stroke-2',
						major && mark === 'faint' && 'fill-primary/25',
						major && (mark === 'on' || mark === 'focus') && 'fill-primary'
					]}
				/>
			{/if}
			{#if label}
				<text
					x={tri.cx}
					y={tri.cy}
					text-anchor="middle"
					dominant-baseline="central"
					class="pointer-events-none fill-base-content stroke-base-100 stroke-[6] font-display text-[26px] font-bold [paint-order:stroke]"
				>
					{label}
				</text>
			{/if}
		</g>
	{/each}

	{#if domain}
		<polygon
			points={domainPoints}
			class="pointer-events-none fill-none stroke-base-content stroke-[5] [stroke-dasharray:18_10]"
		/>
	{/if}

	{#each geometry.nodes as node (`${node.x},${node.y}`)}
		{@const mark = nodeMark(node.pitch)}
		{@const heat = nodeHeat?.(node.pitch) ?? null}
		{#snippet disc()}
			<circle
				cx={node.x}
				cy={node.y}
				r="23"
				class={[
					'stroke-2 group-focus-visible:stroke-accent group-focus-visible:stroke-[8]',
					mark === 'off' && 'fill-base-100 stroke-base-content/35',
					mark === 'faint' && 'fill-base-100 stroke-base-content/15',
					mark === 'on' && 'fill-base-content stroke-base-content',
					mark === 'focus' && 'fill-accent stroke-base-content stroke-[5]'
				]}
			/>
			{#if heat !== null && mark !== 'focus'}
				<circle
					cx={node.x}
					cy={node.y}
					r="23"
					fill-opacity={heat}
					class="fill-primary stroke-base-content/60 stroke-2"
				/>
			{/if}
			<text
				x={node.x}
				y={node.y}
				text-anchor="middle"
				dominant-baseline="central"
				class={[
					'pointer-events-none font-display text-[22px] font-semibold tabular-nums',
					mark === 'off' && heat === null && 'fill-base-content/70',
					mark === 'off' && heat !== null && heat <= HEAT_FLIP && 'fill-base-content',
					mark === 'off' && heat !== null && heat > HEAT_FLIP && 'fill-primary-content',
					mark === 'faint' && 'fill-base-content/30',
					mark === 'on' && 'fill-base-100',
					mark === 'focus' && 'fill-accent-content'
				]}
			>
				{nodeLabel(node.pitch)}
			</text>
		{/snippet}
		{#if onnode}
			<g
				role="button"
				tabindex={node.first ? 0 : -1}
				aria-label={(nodeName ?? nodeLabel)(node.pitch)}
				onclick={() => onnode(node.pitch)}
				onkeydown={(e) => key(e, () => onnode(node.pitch))}
				class="group cursor-pointer outline-none"
			>
				{@render disc()}
			</g>
		{:else}
			<g>{@render disc()}</g>
		{/if}
	{/each}
</svg>

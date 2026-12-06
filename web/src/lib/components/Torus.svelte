<script lang="ts" module>
	// Geometri: kafes düzlemindeki her nokta, çekirdek tabanında (u, v) koordinatı alır.
	// u ve v'nin 1'e göre kalanları torusun iki açısıdır. Buradaki her şey N'den bağımsızdır.
	import { latticeXY, type Chord, type Tonnetz } from '#lib/tonnetz/index.js';
	import type { Mark } from '#lib/components/Lattice.svelte';

	type Vec2 = [number, number];
	type Vec3 = [number, number, number];
	type LayerName = 'major' | 'majorFaint' | 'blank' | 'hatch' | 'hatchFaint' | 'edge' | 'focus';
	type Layer = { name: LayerName; flat: Float32Array; uv: Float32Array; index: Uint32Array };
	type ModelNode = { key: string; pitch: number; x: number; y: number };

	/** Torusun temel paralelkenarı. A halka yönü (uzun kenar), B boru yönüdür. */
	type Frame = {
		A: Vec2;
		B: Vec2;
		det: number;
		/** Halka ve boru çevreleri (dikdörtgene açılmış hâlde). */
		Lu: number;
		Lv: number;
		/** Halka yarıçapı boru yarıçapından büyük kalsın diye halka yönündeki esneme. */
		stretch: number;
		cx: number;
		cy: number;
	};

	type Model = { frame: Frame; layers: Layer[]; nodes: ModelNode[] };

	const NODE_RADIUS = 0.23; // düzlem kafesteki düğüm dairesiyle aynı oran
	const EDGE_HALF_WIDTH = 0.022;
	const FOCUS_INSET = 0.2;
	const HATCH_TILE = 0.3; // çizgili desenin bir karosu (kafes birimi)
	const RING_RATIO = 2.1; // halka yarıçapı / boru yarıçapı alt sınırı
	const FOV = 26;
	const TILT = -1.02; // sarılma bittiğinde torusun izleyiciye eğimi (radyan)
	const TURN = 0.7; // boru aşamasında yana dönüş (radyan)
	const DISC_LIFT = 0.45; // düğüm dairesinin yüzeyden yüksekliği (yarıçap oranı)
	const DISC_PULL = 0.8; // düğüm dairesinin izleyiciye doğru kayması (yarıçap oranı)
	const DISC_SHRINK = 0.72; // torus üzerinde düğüm dairesinin küçülme oranı

	const cross = (p: Vec2, q: Vec2) => p[0] * q[1] - p[1] * q[0];
	const flatXY = (i: number, j: number): Vec2 => {
		const [x, y] = latticeXY(i, j);
		return [x, -y]; // üç boyutta y yukarı doğru artar
	};

	function makeFrame(t: Tonnetz): Frame {
		const [v1, v2] = t.kernelBasis();
		let A = flatXY(...v1);
		let B = flatXY(...v2);
		if (Math.hypot(...B) > Math.hypot(...A)) [A, B] = [B, A];
		if (A[0] < 0) A = [-A[0], -A[1]];
		if (cross(A, B) < 0) B = [-B[0], -B[1]];
		const det = cross(A, B);
		const Lu = Math.hypot(...A);
		const Lv = det / Lu;
		return {
			A,
			B,
			det,
			Lu,
			Lv,
			stretch: Math.max(1, (RING_RATIO * Lv) / Lu),
			cx: (A[0] + B[0]) / 2,
			cy: (A[1] + B[1]) / 2
		};
	}

	class Patch {
		flat: number[] = [];
		uv: number[] = [];
		index: number[] = [];

		vertex(x: number, y: number, u = 0, v = 0): number {
			this.flat.push(x, y);
			this.uv.push(u, v);
			return this.flat.length / 2 - 1;
		}

		/** p0, p1, p2 üçgenini k x k küçük üçgene böler (yüzey bükülebilsin diye). */
		triangle(p0: Vec2, p1: Vec2, p2: Vec2, k: number) {
			const rows: number[][] = [];
			for (let a = 0; a <= k; a++) {
				const row: number[] = [];
				for (let b = 0; b <= k - a; b++) {
					const dx = ((p1[0] - p0[0]) * a + (p2[0] - p0[0]) * b) / k;
					const dy = ((p1[1] - p0[1]) * a + (p2[1] - p0[1]) * b) / k;
					row.push(this.vertex(p0[0] + dx, p0[1] + dy, dx / HATCH_TILE, dy / HATCH_TILE));
				}
				rows.push(row);
			}
			for (let a = 0; a < k; a++) {
				for (let b = 0; b < k - a; b++) {
					this.index.push(rows[a][b], rows[a + 1][b], rows[a][b + 1]);
					if (b < k - a - 1) this.index.push(rows[a + 1][b], rows[a + 1][b + 1], rows[a][b + 1]);
				}
			}
		}

		/** İki eğri arasındaki şerit: p0-p1 kenarı ile q0-q1 kenarı, k parçada. */
		strip(p0: Vec2, p1: Vec2, q0: Vec2, q1: Vec2, k: number) {
			let prev: [number, number] | null = null;
			for (let s = 0; s <= k; s++) {
				const f = s / k;
				const a = this.vertex(p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f);
				const b = this.vertex(q0[0] + (q1[0] - q0[0]) * f, q0[1] + (q1[1] - q0[1]) * f);
				if (prev) this.index.push(prev[0], prev[1], a, prev[1], b, a);
				prev = [a, b];
			}
		}

		/** p-q kenarı boyunca ince şerit. */
		ribbon(p: Vec2, q: Vec2, halfWidth: number, k: number) {
			const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
			const nx = (-(q[1] - p[1]) / len) * halfWidth;
			const ny = ((q[0] - p[0]) / len) * halfWidth;
			this.strip(
				[p[0] + nx, p[1] + ny],
				[q[0] + nx, q[1] + ny],
				[p[0] - nx, p[1] - ny],
				[q[0] - nx, q[1] - ny],
				k
			);
		}
	}

	function buildModel(t: Tonnetz, chordMark: (c: Chord) => Mark): Model {
		const frame = makeFrame(t);
		const { A, B, det } = frame;
		const k = Math.min(8, Math.max(3, Math.round(28 / Math.sqrt(t.N))));
		const patches: Record<LayerName, Patch> = {
			major: new Patch(),
			majorFaint: new Patch(),
			blank: new Patch(),
			hatch: new Patch(),
			hatchFaint: new Patch(),
			edge: new Patch(),
			focus: new Patch()
		};
		const nodes = new Map<string, ModelNode>();
		const eps = 1e-9;
		const reach = Math.ceil(Math.hypot(...A) + Math.hypot(...B)) + 1;
		let count = 0;

		for (let j = -reach; j <= reach; j++) {
			for (let i = -reach; i <= reach; i++) {
				const p = flatXY(i, j);
				const u = cross(p, B) / det;
				const v = cross(A, p) / det;
				if (u < -eps || u >= 1 - eps || v < -eps || v >= 1 - eps) continue;
				count++;
				const root = t.pitchAt(i, j);
				const triangles: [Chord, [number, number][]][] = [
					[
						{ kind: 'M', root },
						[
							[i, j],
							[i + 1, j],
							[i, j + 1]
						]
					],
					[
						{ kind: 'm', root },
						[
							[i, j],
							[i + 1, j],
							[i + 1, j - 1]
						]
					]
				];
				for (const [chord, corners] of triangles) {
					const mark = chordMark(chord);
					const major = chord.kind === 'M';
					const pts = corners.map(([ci, cj]) => flatXY(ci, cj));
					const layer: LayerName =
						mark === 'off'
							? 'blank'
							: mark === 'faint'
								? major
									? 'majorFaint'
									: 'hatchFaint'
								: major
									? 'major'
									: 'hatch';
					patches[layer].triangle(pts[0], pts[1], pts[2], k);
					const gx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3;
					const gy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
					for (let e = 0; e < 3; e++) {
						const p0 = pts[e];
						const p1 = pts[(e + 1) % 3];
						patches.edge.ribbon(p0, p1, EDGE_HALF_WIDTH, k);
						if (mark === 'focus') {
							const inset = (q: Vec2): Vec2 => [
								q[0] + (gx - q[0]) * FOCUS_INSET,
								q[1] + (gy - q[1]) * FOCUS_INSET
							];
							patches.focus.strip(p0, p1, inset(p0), inset(p1), k);
						}
					}
					corners.forEach(([ci, cj], c) => {
						const key = `${ci},${cj}`;
						if (!nodes.has(key)) {
							nodes.set(key, { key, pitch: t.pitchAt(ci, cj), x: pts[c][0], y: pts[c][1] });
						}
					});
				}
			}
		}
		if (count !== t.N) throw new Error(`Temel bölgede ${t.N} yerine ${count} düğüm bulundu.`);

		const layers = (Object.keys(patches) as LayerName[])
			.filter((name) => patches[name].index.length > 0)
			.map((name) => ({
				name,
				flat: new Float32Array(patches[name].flat),
				uv: new Float32Array(patches[name].uv),
				index: new Uint32Array(patches[name].index)
			}));
		return { frame, layers, nodes: [...nodes.values()] };
	}

	/**
	 * Düzlemdeki (x, y) noktasının sarılma sırasındaki yeri.
	 * s1: düzlem boruya kıvrılır (uzaklıklar korunur). s2: boru halka olarak kapanır.
	 */
	function place(
		f: Frame,
		s1: number,
		s2: number,
		x: number,
		y: number,
		out: Float32Array | number[],
		o: number
	) {
		const u = (x * f.B[1] - y * f.B[0]) / f.det - 0.5;
		const v = (f.A[0] * y - f.A[1] * x) / f.det - 0.5;
		// Paralelkenar dikdörtgene açılır.
		const gx = x - f.cx + (u * f.Lu - (x - f.cx)) * s1;
		const gy = y - f.cy + (v * f.Lv - (y - f.cy)) * s1;
		// Boru: x ekseni çevresinde, izleyiciden uzağa doğru kıvrılır.
		const k1 = (2 * Math.PI * s1) / f.Lv;
		let y1 = gy;
		let z1 = 0;
		if (k1 > 1e-6) {
			y1 = Math.sin(k1 * gy) / k1;
			z1 = -(1 - Math.cos(k1 * gy)) / k1;
		}
		// Halka: borunun ekseni z ekseni çevresinde çembere kapanır.
		const a = gx * (1 + (f.stretch - 1) * s2);
		const k2 = (2 * Math.PI * s2) / (f.Lu * f.stretch);
		if (k2 > 1e-6) {
			const rho = 1 / k2 - y1;
			out[o] = Math.sin(k2 * a) * rho;
			out[o + 1] = 1 / k2 - Math.cos(k2 * a) * rho;
		} else {
			out[o] = a;
			out[o + 1] = y1;
		}
		out[o + 2] = z1;
	}

	function webglAvailable(): boolean {
		try {
			const gl = document.createElement('canvas').getContext('webgl2');
			gl?.getExtension('WEBGL_lose_context')?.loseContext();
			return !!gl;
		} catch {
			return false;
		}
	}
</script>

<script lang="ts">
	// Tonnetz kafesinin torusa sarılışı (Three.js, Threlte).
	// progress = 0: temel paralelkenar düz durur. progress = 1: kapalı torus.
	// Majör üçgenler düz dolu, minör üçgenler çizgilidir (düzlem kafesle aynı kural).
	import { onMount } from 'svelte';
	import { Canvas, T } from '@threlte/core';
	import {
		BufferAttribute,
		BufferGeometry,
		CanvasTexture,
		Color,
		DoubleSide,
		MeshBasicMaterial,
		NoToneMapping,
		Quaternion,
		RepeatWrapping,
		SRGBColorSpace,
		SpriteMaterial,
		Vector3,
		WebGLRenderer,
		type Material
	} from 'three';
	import MonitorX from '@lucide/svelte/icons/monitor-x';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		t: Tonnetz;
		/** 0 ile 1 arası: 0 düz kafes, 0,5 boru, 1 kapalı torus. */
		progress?: number;
		/** off: boş. on: dolu. focus: dolu ve kalın çerçeve. faint: soluk. */
		chordMark?: (c: Chord) => Mark;
		nodeMark?: (pitch: number) => Mark;
		nodeLabel?: (pitch: number) => string;
		/** PNG dışa aktarımı için canvas öğesi (downloadCanvasPng ile kullanılır). */
		canvas?: HTMLCanvasElement;
		/** Erişilebilir ad. Verilmezse kafes adı kullanılır. */
		label?: string;
		class?: string;
	};

	let {
		t,
		progress = 1,
		chordMark = () => 'on',
		nodeMark = () => 'off',
		nodeLabel = (p) => String(p),
		canvas = $bindable(),
		label,
		class: className = 'aspect-[4/3]'
	}: Props = $props();

	type Rgb = [number, number, number];
	type Palette = {
		paper: Rgb;
		ink: Rgb;
		primary: Rgb;
		secondary: Rgb;
		accent: Rgb;
		accentInk: Rgb;
		font: string;
	};

	let host = $state<HTMLDivElement>();
	let width = $state(4);
	let height = $state(3);
	let mounted = $state(false);
	let webgl = $state(true);
	let palette = $state.raw<Palette>();
	let view = $state.raw<[number, number, number, number]>([0, 0, 0, 1]);

	/** Görünümü başlangıç yönüne döndürür. bind:this ile çağrılır. */
	export function resetView() {
		view = [0, 0, 0, 1];
	}

	// Tema renkleri hesaplanmış CSS değişkenlerinden okunur. Three.js oklch çözemediği için
	// renk bir pikselde boyanıp geri okunur.
	function readPalette(el: HTMLElement): Palette | undefined {
		const style = getComputedStyle(el);
		const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
		if (!ctx) return undefined;
		const rgb = (name: string): Rgb => {
			ctx.clearRect(0, 0, 1, 1);
			ctx.fillStyle = style.getPropertyValue(name).trim();
			ctx.fillRect(0, 0, 1, 1);
			const d = ctx.getImageData(0, 0, 1, 1).data;
			return [d[0], d[1], d[2]];
		};
		return {
			paper: rgb('--color-base-100'),
			ink: rgb('--color-base-content'),
			primary: rgb('--color-primary'),
			secondary: rgb('--color-secondary'),
			accent: rgb('--color-accent'),
			accentInk: rgb('--color-accent-content'),
			font: style.getPropertyValue('--font-display').trim() || 'sans-serif'
		};
	}

	onMount(() => {
		mounted = true;
		webgl = webglAvailable();
		if (!webgl || !host) return;
		const el = host;
		const refresh = () => (palette = readPalette(el));
		refresh();
		// Tema değişince renkler yeniden okunur.
		const observer = new MutationObserver(refresh);
		observer.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['data-theme', 'class']
		});
		// Düğüm numaraları yerel yazı tipi yüklendikten sonra yeniden çizilir.
		void document.fonts?.ready.then(refresh);
		return () => observer.disconnect();
	});

	const css = (c: Rgb, alpha = 1) => `rgb(${c[0]} ${c[1]} ${c[2]} / ${alpha})`;
	const mix = (c: Rgb, d: Rgb, f: number): Rgb => [
		c[0] + (d[0] - c[0]) * f,
		c[1] + (d[1] - c[1]) * f,
		c[2] + (d[2] - c[2]) * f
	];
	const color = (c: Rgb) => new Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, SRGBColorSpace);

	function hatchTexture(paper: Rgb, stripe: Rgb): CanvasTexture {
		const size = 64;
		const el = document.createElement('canvas');
		el.width = el.height = size;
		const ctx = el.getContext('2d')!;
		ctx.fillStyle = css(paper);
		ctx.fillRect(0, 0, size, size);
		ctx.strokeStyle = css(stripe);
		ctx.lineWidth = (size / Math.SQRT2) * 0.55;
		for (const shift of [-size, 0, size]) {
			ctx.beginPath();
			ctx.moveTo(shift - size, -size);
			ctx.lineTo(shift + 2 * size, 2 * size);
			ctx.stroke();
		}
		const texture = new CanvasTexture(el);
		texture.wrapS = texture.wrapT = RepeatWrapping;
		texture.colorSpace = SRGBColorSpace;
		texture.anisotropy = 4;
		return texture;
	}

	function discTexture(p: Palette, mark: Mark, text: string): CanvasTexture {
		const size = 128;
		const el = document.createElement('canvas');
		el.width = el.height = size;
		const ctx = el.getContext('2d')!;
		const fill = mark === 'on' ? p.ink : mark === 'focus' ? p.accent : p.paper;
		const line = mark === 'faint' ? mix(p.paper, p.ink, 0.2) : p.ink;
		const ink =
			mark === 'on'
				? p.paper
				: mark === 'focus'
					? p.accentInk
					: mark === 'faint'
						? mix(p.paper, p.ink, 0.35)
						: p.ink;
		const border = mark === 'focus' ? 12 : 6;
		ctx.beginPath();
		ctx.arc(size / 2, size / 2, size / 2 - border / 2 - 1, 0, 2 * Math.PI);
		ctx.fillStyle = css(fill);
		ctx.fill();
		ctx.lineWidth = border;
		ctx.strokeStyle = css(line);
		ctx.stroke();
		ctx.fillStyle = css(ink);
		ctx.font = `600 ${text.length > 2 ? 46 : 60}px ${p.font}`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(text, size / 2, size / 2 + 4);
		const texture = new CanvasTexture(el);
		texture.colorSpace = SRGBColorSpace;
		texture.anisotropy = 4;
		return texture;
	}

	// Yüzey malzemeleri. Üçgenler şeritlerin arkasında kalsın diye derinlikte biraz geri itilir.
	const materials = $derived.by(() => {
		if (!palette) return undefined;
		const p = palette;
		const face = (options: ConstructorParameters<typeof MeshBasicMaterial>[0], offset = 2) =>
			new MeshBasicMaterial({
				side: DoubleSide,
				polygonOffset: offset > 0,
				polygonOffsetFactor: offset,
				polygonOffsetUnits: offset,
				...options
			});
		const out: Record<LayerName, MeshBasicMaterial> = {
			major: face({ color: color(p.primary) }),
			majorFaint: face({ color: color(mix(p.paper, p.primary, 0.25)) }),
			blank: face({ color: color(p.paper) }),
			hatch: face({ map: hatchTexture(p.paper, p.secondary) }),
			hatchFaint: face({ map: hatchTexture(p.paper, mix(p.paper, p.secondary, 0.35)) }),
			edge: face({ color: color(mix(p.paper, p.ink, 0.72)) }, 0),
			focus: face({ color: color(p.ink) }, 1)
		};
		return out;
	});

	const model = $derived(buildModel(t, chordMark));

	const meshes = $derived(
		model.layers.map((layer) => {
			const geometry = new BufferGeometry();
			geometry.setAttribute(
				'position',
				new BufferAttribute(new Float32Array((layer.flat.length / 2) * 3), 3)
			);
			geometry.setAttribute('uv', new BufferAttribute(layer.uv, 2));
			geometry.setIndex(new BufferAttribute(layer.index, 1));
			return { name: layer.name, flat: layer.flat, geometry };
		})
	);

	// Düğüm daireleri: her (numara, işaret) çifti için bir doku.
	const discs = $derived.by(() => {
		const cache = new Map<string, SpriteMaterial>();
		if (!palette) return cache;
		for (const node of model.nodes) {
			const mark = nodeMark(node.pitch);
			const text = nodeLabel(node.pitch);
			const key = `${mark}|${text}`;
			if (!cache.has(key)) {
				cache.set(
					key,
					new SpriteMaterial({ map: discTexture(palette, mark, text), alphaTest: 0.5 })
				);
			}
		}
		return cache;
	});
	const discOf = (pitch: number) => discs.get(`${nodeMark(pitch)}|${nodeLabel(pitch)}`);

	const dispose = (items: Iterable<Material>) => {
		for (const item of items) {
			(item as MeshBasicMaterial).map?.dispose();
			item.dispose();
		}
	};
	$effect(() => {
		const current = materials;
		return () => current && dispose(Object.values(current));
	});
	$effect(() => {
		const current = discs;
		return () => dispose(current.values());
	});
	$effect(() => {
		const current = meshes;
		return () => current.forEach((mesh) => mesh.geometry.dispose());
	});

	// Sarılma: bütün köşeler yeniden yerleştirilir. Şekil her adımda ortalanır ve kadraja sığdırılır.
	const pose = $derived.by(() => {
		const f = model.frame;
		const p = Math.min(1, Math.max(0, progress));
		const s1 = Math.min(1, 2 * p);
		const s2 = Math.max(0, 2 * p - 1);
		const lo = [Infinity, Infinity, Infinity];
		const hi = [-Infinity, -Infinity, -Infinity];
		for (const mesh of meshes) {
			const attribute = mesh.geometry.getAttribute('position') as BufferAttribute;
			const array = attribute.array as Float32Array;
			for (let i = 0, o = 0; i < mesh.flat.length; i += 2, o += 3) {
				place(f, s1, s2, mesh.flat[i], mesh.flat[i + 1], array, o);
				for (let c = 0; c < 3; c++) {
					if (array[o + c] < lo[c]) lo[c] = array[o + c];
					if (array[o + c] > hi[c]) hi[c] = array[o + c];
				}
			}
			attribute.needsUpdate = true;
		}
		const center: Vec3 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
		let radius = 0;
		for (const mesh of meshes) {
			const array = mesh.geometry.getAttribute('position').array;
			for (let o = 0; o < array.length; o += 3) {
				const d = Math.hypot(
					array[o] - center[0],
					array[o + 1] - center[1],
					array[o + 2] - center[2]
				);
				if (d > radius) radius = d;
			}
		}
		// Düğümlerin yüzeydeki yeri ve dışa bakan birim normali.
		const h = 1e-3;
		const here = [0, 0, 0];
		const du = [0, 0, 0];
		const dv = [0, 0, 0];
		const nodes = model.nodes.map((node) => {
			place(f, s1, s2, node.x, node.y, here, 0);
			place(f, s1, s2, node.x + h, node.y, du, 0);
			place(f, s1, s2, node.x, node.y + h, dv, 0);
			const ax = du[0] - here[0],
				ay = du[1] - here[1],
				az = du[2] - here[2];
			const bx = dv[0] - here[0],
				by = dv[1] - here[1],
				bz = dv[2] - here[2];
			const nx = ay * bz - az * by,
				ny = az * bx - ax * bz,
				nz = ax * by - ay * bx;
			const length = Math.hypot(nx, ny, nz) || 1;
			return {
				at: [here[0], here[1], here[2]] as Vec3,
				normal: [nx / length, ny / length, nz / length] as Vec3
			};
		});
		// Boru aşamasında şekil yana döner (borunun ağzı görünsün), halka kapanırken öne eğilir.
		return {
			center,
			radius: radius + 2 * NODE_RADIUS,
			nodes,
			turn: TURN * s1 * (1 - s2),
			disc: 2 * NODE_RADIUS * (1 - (1 - DISC_SHRINK) * s2),
			tilt: TILT * s2
		};
	});

	const distance = $derived.by(() => {
		const vertical = (FOV * Math.PI) / 360;
		const horizontal = Math.atan(Math.tan(vertical) * (width / Math.max(1, height)));
		return (pose.radius / Math.sin(Math.min(vertical, horizontal))) * 1.02;
	});

	// Yön: kullanıcının döndürmesi, sarılmayla gelen dönüşün üstüne uygulanır.
	const orientation = $derived.by(() => {
		const q = new Quaternion(...view)
			.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), pose.tilt))
			.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), pose.turn));
		const toCamera = new Vector3(0, 0, 1).applyQuaternion(q.clone().invert());
		return { q: [q.x, q.y, q.z, q.w] as [number, number, number, number], toCamera };
	});

	// Düğüm daireleri yüzeyin biraz dışında ve izleyiciye doğru durur. Böylece yüzey daireyi kesmez.
	const discPositions = $derived(
		pose.nodes.map(({ at, normal }): Vec3 => {
			const c = orientation.toCamera;
			const r = pose.disc / 2;
			return [
				at[0] + r * (DISC_LIFT * normal[0] + DISC_PULL * c.x),
				at[1] + r * (DISC_LIFT * normal[1] + DISC_PULL * c.y),
				at[2] + r * (DISC_LIFT * normal[2] + DISC_PULL * c.z)
			];
		})
	);

	function rotate(dx: number, dy: number) {
		const q = new Quaternion()
			.setFromAxisAngle(new Vector3(0, 1, 0), dx)
			.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), dy))
			.multiply(new Quaternion(...view))
			.normalize();
		view = [q.x, q.y, q.z, q.w];
	}

	let drag: { id: number; x: number; y: number } | null = null;

	function pointerdown(event: PointerEvent) {
		if (event.button !== 0) return;
		drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function pointermove(event: PointerEvent) {
		if (!drag || drag.id !== event.pointerId) return;
		rotate((event.clientX - drag.x) * 0.008, (event.clientY - drag.y) * 0.008);
		drag = { id: drag.id, x: event.clientX, y: event.clientY };
	}

	function pointerup(event: PointerEvent) {
		if (drag?.id === event.pointerId) drag = null;
	}

	function keydown(event: KeyboardEvent) {
		const step = Math.PI / 18;
		const moves: Record<string, [number, number]> = {
			ArrowLeft: [-step, 0],
			ArrowRight: [step, 0],
			ArrowUp: [0, -step],
			ArrowDown: [0, step]
		};
		if (event.key in moves) {
			event.preventDefault();
			rotate(...moves[event.key]);
		} else if (event.key === 'Home') {
			event.preventDefault();
			resetView();
		}
	}

	// preserveDrawingBuffer: PNG dışa aktarımı çizimden sonra da canvas içeriğini okuyabilsin.
	let renderer = $state.raw<WebGLRenderer>();

	function createRenderer(element: HTMLCanvasElement) {
		const created = new WebGLRenderer({
			canvas: element,
			antialias: true,
			preserveDrawingBuffer: true,
			powerPreference: 'low-power'
		});
		queueMicrotask(() => {
			canvas = element;
			renderer = created;
		});
		return created;
	}

	// Zemin rengi çiziciye doğrudan verilir. Sahneye bağlanan renk nesnesi
	// üretim yapısında uygulanmıyordu (zemin siyah kalıyordu).
	$effect(() => {
		if (renderer && palette) renderer.setClearColor(color(palette.paper), 1);
	});
</script>

<div
	bind:this={host}
	bind:clientWidth={width}
	bind:clientHeight={height}
	class="relative w-full {className}"
>
	{#if !mounted}
		<div class="size-full skeleton rounded-none" role="status" aria-label={m.torus_loading()}></div>
	{:else if !webgl}
		<div class="flex size-full items-center border-[1.5px] border-base-content bg-base-100 p-4">
			<div role="alert" class="alert alert-vertical alert-warning sm:alert-horizontal">
				<MonitorX class="size-6 shrink-0" aria-hidden="true" />
				<span>{m.torus_no_webgl()}</span>
			</div>
		</div>
	{:else if palette && materials}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div
			role="application"
			aria-label={label ?? m.lattice_label({ n: t.N })}
			tabindex="0"
			class="size-full cursor-grab touch-pan-y outline-offset-2 outline-base-content [user-select:none] focus-visible:outline-[3px] active:cursor-grabbing"
			onpointerdown={pointerdown}
			onpointermove={pointermove}
			onpointerup={pointerup}
			onpointercancel={pointerup}
			onkeydown={keydown}
		>
			<Canvas renderMode="on-demand" toneMapping={NoToneMapping} dpr={[2, 3]} {createRenderer}>
				<T.PerspectiveCamera
					makeDefault
					fov={FOV}
					near={0.1}
					far={1000}
					position={[0, 0, distance]}
				/>
				<T.Group quaternion={orientation.q}>
					<T.Group position={[-pose.center[0], -pose.center[1], -pose.center[2]]}>
						{#each meshes as mesh (mesh.name)}
							<T.Mesh
								geometry={mesh.geometry}
								material={materials[mesh.name]}
								frustumCulled={false}
							/>
						{/each}
						{#each model.nodes as node, i (node.key)}
							<T.Sprite
								position={discPositions[i]}
								scale={[pose.disc, pose.disc, 1]}
								material={discOf(node.pitch)}
							/>
						{/each}
					</T.Group>
				</T.Group>
			</Canvas>
		</div>
	{/if}
</div>

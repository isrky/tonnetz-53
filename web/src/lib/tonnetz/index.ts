// Python çekirdeğinin (math/src/tonnetz) TypeScript karşılığı.
// Buradaki her işlev, index.spec.ts içinde data/*.json ile karşılaştırılır.
// Bileşim kuralı: "PL", önce P, sonra L demektir.

export type Kind = 'M' | 'm';
export type Chord = { kind: Kind; root: number };
export type Op = 'P' | 'L' | 'R';
export type Word = 'PL' | 'PR' | 'LR';

export const TETS = [12, 19, 31, 41, 53] as const;
export const WORDS: Word[] = ['PL', 'PR', 'LR'];

const mod = (x: number, n: number) => ((x % n) + n) % n;

export function gcd(a: number, b: number): number {
	a = Math.abs(a);
	b = Math.abs(b);
	while (b) [a, b] = [b, a % b];
	return a;
}

export const chordKey = (c: Chord) => `${c.kind}${c.root}`;
export const sameChord = (c: Chord, d: Chord) => c.kind === d.kind && c.root === d.root;

export class Tonnetz {
	readonly N: number;
	readonly a: number;
	readonly b: number;
	readonly fifth: number;
	readonly chords: Chord[];
	private readonly fifthInverse: number;

	constructor(N: number, a: number, b: number) {
		this.N = N;
		this.a = mod(a, N);
		this.b = mod(b, N);
		this.fifth = mod(a + b, N);
		const signed = new Set<number>();
		for (const s of [this.a, this.b, this.fifth]) {
			signed.add(s);
			signed.add(mod(-s, N));
		}
		if (N < 3 || signed.has(0) || signed.size !== 6 || gcd(gcd(this.a, this.b), N) !== 1) {
			throw new Error(`Yozlaşmış parametreler: N=${N}, a=${a}, b=${b}`);
		}
		this.chords = [
			...Array.from({ length: N }, (_, x): Chord => ({ kind: 'M', root: x })),
			...Array.from({ length: N }, (_, x): Chord => ({ kind: 'm', root: x }))
		];
		let inv = 0;
		for (let k = 1; k < N; k++) if (mod(k * this.fifth, N) === 1) inv = k;
		this.fifthInverse = inv;
	}

	/** Saf aralıklara (6/5, 5/4, 3/2) en yakın adımlarla N-TET Tonnetz'i. */
	static tet(N: number): Tonnetz {
		const a = Math.round(N * Math.log2(6 / 5));
		const b = Math.round(N * Math.log2(5 / 4));
		if (a + b !== Math.round(N * Math.log2(3 / 2))) {
			throw new Error(`N=${N} için en yakın üçlüler en yakın beşliyi vermiyor.`);
		}
		return new Tonnetz(N, a, b);
	}

	get edgeCount(): number {
		return this.edges().length;
	}

	edges(): [number, number][] {
		const seen = new Set<string>();
		const out: [number, number][] = [];
		for (let x = 0; x < this.N; x++) {
			for (const s of [this.a, this.b, this.fifth]) {
				const y = mod(x + s, this.N);
				const e: [number, number] = x < y ? [x, y] : [y, x];
				const key = e.join('-');
				if (!seen.has(key)) {
					seen.add(key);
					out.push(e);
				}
			}
		}
		return out;
	}

	get eulerCharacteristic(): number {
		return this.N - this.edgeCount + this.chords.length;
	}

	neighbors(x: number): number[] {
		const out = new Set<number>();
		for (const d of [this.a, this.b, this.fifth]) {
			out.add(mod(x + d, this.N));
			out.add(mod(x - d, this.N));
		}
		return [...out].sort((p, q) => p - q);
	}

	/** Akorun sesleri: kök, üçlü, beşli sırasıyla. */
	pitches(c: Chord): [number, number, number] {
		const third = c.kind === 'M' ? this.b : this.a;
		return [mod(c.root, this.N), mod(c.root + third, this.N), mod(c.root + this.fifth, this.N)];
	}

	P(c: Chord): Chord {
		return { kind: c.kind === 'M' ? 'm' : 'M', root: c.root };
	}

	L(c: Chord): Chord {
		return c.kind === 'M'
			? { kind: 'm', root: mod(c.root + this.b, this.N) }
			: { kind: 'M', root: mod(c.root - this.b, this.N) };
	}

	R(c: Chord): Chord {
		return c.kind === 'M'
			? { kind: 'm', root: mod(c.root - this.a, this.N) }
			: { kind: 'M', root: mod(c.root + this.a, this.N) };
	}

	op(name: Op, c: Chord): Chord {
		return name === 'P' ? this.P(c) : name === 'L' ? this.L(c) : this.R(c);
	}

	/** Harfleri soldan sağa uygular: apply('PL', c) = L(P(c)). */
	apply(word: string, c: Chord): Chord {
		for (const letter of word) c = this.op(letter as Op, c);
		return c;
	}

	/** Dönüşümde hareket eden tek sesin adım büyüklüğü. */
	movingStep(name: Op): number {
		const c: Chord = { kind: 'M', root: 0 };
		const before = this.pitches(c);
		const after = this.pitches(this.op(name, c));
		const oldPitch = before.find((p) => !after.includes(p))!;
		const newPitch = after.find((p) => !before.includes(p))!;
		const diff = mod(newPitch - oldPitch, this.N);
		return Math.min(diff, this.N - diff);
	}

	/** İki harfli bileşimin majör akorlardaki ötelemesi: M(x) -> M(x + sonuç). */
	translation(word: Word): number {
		return this.apply(word, { kind: 'M', root: 0 }).root;
	}

	/** Başlangıç akoruna dönülene kadar uğranan akorlar. */
	cycle(word: Word, start: Chord = { kind: 'M', root: 0 }): Chord[] {
		const out = [start];
		let c = start;
		for (let i = 0; ;) {
			c = this.op(word[i % word.length] as Op, c);
			i++;
			if (sameChord(c, start) && i % word.length === 0) return out;
			out.push(c);
		}
	}

	chainIndex(x: number): number {
		return mod(x * this.fifthInverse, this.N);
	}

	/** k0 konumundan başlayan n ardışık beşlilik zincir (zincir sırasıyla). */
	chain(n: number, k0 = 0): number[] {
		return Array.from({ length: n }, (_, i) => mod(this.fifth * (k0 + i), this.N));
	}

	chordsWithin(pitchSet: Iterable<number>): Chord[] {
		const s = new Set([...pitchSet].map((p) => mod(p, this.N)));
		return this.chords.filter((c) => this.pitches(c).every((p) => s.has(p)));
	}

	edgesWithin(pitchSet: Iterable<number>): [number, number][] {
		const s = new Set([...pitchSet].map((p) => mod(p, this.N)));
		return this.edges()
			.filter(([x, y]) => s.has(x) && s.has(y))
			.sort((e, f) => e[0] - f[0] || e[1] - f[1]);
	}

	distancesFrom(x: number): number[] {
		const dist = new Array<number>(this.N).fill(-1);
		dist[mod(x, this.N)] = 0;
		const queue = [mod(x, this.N)];
		for (let head = 0; head < queue.length; head++) {
			const u = queue[head];
			for (const v of this.neighbors(u)) {
				if (dist[v] < 0) {
					dist[v] = dist[u] + 1;
					queue.push(v);
				}
			}
		}
		return dist;
	}

	diameter(): number {
		return Math.max(...this.distancesFrom(0));
	}

	/** Karar perdesinden başlayıp adımları toplayarak dizinin perdeleri. */
	scale(tonic: number, steps: number[]): number[] {
		const out: number[] = [];
		let x = tonic;
		for (const s of steps) {
			out.push(mod(x, this.N));
			x += s;
		}
		return out;
	}

	/** Kafes noktası (i, j) -> i · beşli + j · büyük üçlü (mod N). */
	pitchAt(i: number, j: number): number {
		return mod(i * this.fifth + j * this.b, this.N);
	}

	/** Perdesi 0 olan kafes noktalarının kısa tabanı (torusun temel paralelkenarı). */
	kernelBasis(): [[number, number], [number, number]] {
		const N = this.N;
		const norm2 = (i: number, j: number) => i * i + i * j + j * j;
		const vecs: [number, number][] = [];
		for (let i = -N; i <= N; i++) {
			for (let j = -N; j <= N; j++) {
				if ((i !== 0 || j !== 0) && this.pitchAt(i, j) === 0) vecs.push([i, j]);
			}
		}
		vecs.sort((u, v) => norm2(...u) - norm2(...v) || v[0] - u[0] || v[1] - u[1]);
		const v1 = vecs[0];
		for (const v2 of vecs.slice(1)) {
			const det = v1[0] * v2[1] - v1[1] * v2[0];
			if (Math.abs(det) === N) return [v1, det < 0 ? [-v2[0], -v2[1]] : v2];
		}
		throw new Error('Çekirdek kafesi için taban bulunamadı.');
	}

	/** f = f0 · 2^(k/N) */
	frequency(pitch: number, f0: number, octave = 0): number {
		return f0 * Math.pow(2, pitch / this.N + octave);
	}
}

/** Üçgen kafeste (i, j) noktasının düzlem koordinatı. y aşağı doğru artar (SVG). */
export function latticeXY(i: number, j: number): [number, number] {
	return [i + j / 2, (-j * Math.sqrt(3)) / 2];
}

// TypeScript çekirdeğini Python çıktısıyla (data/*.json) karşılaştırır.
// İki uygulama birbirini denetler. Beklenen değerler elle yazılmaz.
import { describe, expect, it } from 'vitest';
import { aeu, chain, cycles, diameter, makams, tonnetz, type TetKey } from '../data';
import { TETS, Tonnetz, WORDS, type Op } from './index';

const keys = Object.keys(tonnetz) as TetKey[];

describe('data ile uyum', () => {
	it('aynı N kümesi', () => {
		expect(keys.map(Number)).toEqual([...TETS]);
	});

	it.each(keys)('N=%s: aralıklar, sayımlar, adımlar, ötelemeler', (key) => {
		const d = tonnetz[key];
		const t = Tonnetz.tet(d.N);
		expect([t.a, t.b, t.fifth]).toEqual([d.a, d.b, d.fifth]);
		expect(t.N).toBe(d.nodes);
		expect(t.edgeCount).toBe(d.edges);
		expect(t.chords.length).toBe(d.triangles);
		expect(t.eulerCharacteristic).toBe(d.euler);
		for (const op of ['P', 'L', 'R'] as Op[]) expect(t.movingStep(op)).toBe(d.steps[op]);
		for (const w of WORDS) expect(t.translation(w)).toBe(d.translations[w]);
		expect(t.kernelBasis()).toEqual(d.kernel_basis);
		d.representatives.forEach(([i, j], pitch) => expect(t.pitchAt(i, j)).toBe(pitch));
	});

	it.each(keys)('N=%s: çevrimler', (key) => {
		const t = Tonnetz.tet(Number(key));
		for (const w of WORDS) {
			const d = cycles[key][w];
			const cyc = t.cycle(w);
			expect(cyc.length).toBe(d.length);
			expect(cyc.length).toBe(d.formula);
			expect(cyc).toEqual(d.chords);
		}
	});

	it.each(keys)('N=%s: zincir tablosu', (key) => {
		const t = Tonnetz.tet(Number(key));
		const d = chain[key];
		expect(t.chain(t.N)).toEqual(d.chain_order);
		for (const row of d.table) {
			for (const k0 of [0, 1, Math.floor(t.N / 2)]) {
				const cs = t.chordsWithin(t.chain(row.n, k0));
				expect(cs.filter((c) => c.kind === 'M').length).toBe(row.major);
				expect(cs.filter((c) => c.kind === 'm').length).toBe(row.minor);
			}
		}
	});

	it.each(keys)('N=%s: uzaklıklar ve çap', (key) => {
		const t = Tonnetz.tet(Number(key));
		expect(t.distancesFrom(0)).toEqual(diameter[key].distances_from_0);
		expect(t.diameter()).toBe(diameter[key].diameter);
	});

	it('AEU zinciri', () => {
		const t = Tonnetz.tet(aeu.N);
		const pitches = t.chain(aeu.length, aeu.example_k0);
		expect(pitches).toEqual(aeu.example_pitches);
		const cs = t.chordsWithin(pitches);
		expect(cs).toEqual(aeu.example_chords);
		expect(cs.length).toBe(aeu.total);
	});

	it('makam dizileri', () => {
		const t = Tonnetz.tet(makams.N);
		for (const m of Object.values(makams.makams)) {
			const pitches = t.scale(m.tonic, m.steps);
			expect(pitches).toEqual(m.pitches);
			expect(pitches.map((p) => t.chainIndex(p))).toEqual(m.chain_indices);
			expect(t.chordsWithin(pitches)).toEqual(m.chords);
			expect(t.edgesWithin(pitches)).toEqual(m.edges);
		}
	});
});

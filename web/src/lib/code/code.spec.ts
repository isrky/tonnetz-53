// Kod görüntüleyici verisinin tutarlılığı. Beklenen değerler elle yazılmaz, dosyalar birbiriyle karşılaştırılır.
import { describe, expect, it } from 'vitest';
import { fileIndex, notebookIndex } from './index';
import { figureUrl, notebooks } from './notebooks';
import { sources } from './source';
import { lineText, type Line } from './types';

const targets = new Set(sources.flatMap((f) => f.symbols.map((s) => `${f.slug}.${s.id}`)));
const refs = (lines: Line[]) =>
	lines.flatMap((line) => line.flatMap((t) => (typeof t !== 'string' && t[2] ? [t[2]] : [])));

describe('kod görüntüleyici verisi', () => {
	it('özet, tam veriyle aynı defterleri ve dosyaları listeler', () => {
		expect(notebookIndex.map((n) => n.slug)).toEqual(notebooks.map((n) => n.slug));
		expect(fileIndex.map((f) => f.slug)).toEqual(sources.map((f) => f.slug));
		for (const entry of fileIndex) {
			const file = sources.find((f) => f.slug === entry.slug)!;
			expect(entry.lines).toBe(file.lines.length);
			expect(entry.definitions).toBe(file.symbols.filter((s) => s.kind !== 'constant').length);
		}
	});

	it('her bağlantının hedef tanımı vardır', () => {
		const used = [
			...sources.flatMap((f) => refs(f.lines)),
			...notebooks.flatMap((n) => n.cells.flatMap((c) => (c.type === 'code' ? refs(c.lines) : [])))
		];
		expect(used.length).toBeGreaterThan(0);
		for (const ref of used) expect(targets.has(ref), ref).toBe(true);
	});

	it('defterlerde her metin iki dilde vardır ve her şeklin dosyası bulunur', () => {
		for (const nb of notebooks) {
			expect(nb.title.tr && nb.title.en).toBeTruthy();
			const entry = notebookIndex.find((n) => n.slug === nb.slug)!;
			let figures = 0;
			for (const cell of nb.cells) {
				if (cell.type === 'md') {
					expect(cell.html.tr && cell.html.en, cell.id).toBeTruthy();
					continue;
				}
				expect(cell.lines.map(lineText).join('').trim(), cell.id).not.toBe('');
				for (const output of cell.outputs) {
					if (output.type !== 'image') continue;
					figures += 1;
					expect(figureUrl(output.file), output.file).toBeTruthy();
					expect(output.alt.tr && output.alt.en, output.file).toBeTruthy();
				}
			}
			expect(figures).toBe(entry.figures);
		}
	});

	it('kaynak dosyalarında bölümler satırları eksiksiz ve çakışmasız kaplar', () => {
		for (const file of sources) {
			const covered = new Set<number>();
			for (const segment of file.segments) {
				for (let n = segment.start; n <= segment.end; n++) {
					expect(covered.has(n), `${file.slug}:${n}`).toBe(false);
					covered.add(n);
				}
			}
			file.lines.forEach((line, i) => {
				if (lineText(line).trim()) expect(covered.has(i + 1), `${file.slug}:${i + 1}`).toBe(true);
			});
		}
	});
});

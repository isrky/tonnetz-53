// Defterlerin tam içeriği ve şekil dosyaları. Şekiller yapıya gömülür (dış istek yok).
import data from '../../../../data/notebooks.json';
import type { Notebook } from './types';

export const notebooks = data.notebooks as unknown as Notebook[];

// Sorgu eki verilmez: çevrim dışı yapıda assetsInlineLimit şekilleri HTML dosyasına gömer.
const urls = import.meta.glob<string>('../../../../data/notebooks/*.png', {
	eager: true,
	import: 'default'
});
const byName = new Map(Object.entries(urls).map(([path, url]) => [path.split('/').pop()!, url]));

export const figureUrl = (file: string): string | undefined => byName.get(file);

// Kod görüntüleyici veri türleri (math/export_code.py çıktısı).
import { getLocale } from '#lib/paraglide/runtime.js';

export type Bilingual = { tr: string; en: string };

/** Düz metin ya da [tür, metin] ya da [tür, metin, hedef tanım]. */
export type Token =
	string | [kind: string, text: string] | [kind: string, text: string, ref: string];
export type Line = Token[];

export type Output =
	| { type: 'text'; text: string }
	| { type: 'image'; file: string; width: number; height: number; alt: Bilingual };

export type MarkdownCell = {
	id: string;
	type: 'md';
	html: Bilingual;
	heading?: Bilingual & { level: number };
};
export type CodeCell = {
	id: string;
	type: 'code';
	n: number;
	setup: boolean;
	lines: Line[];
	outputs: Output[];
};
export type Cell = MarkdownCell | CodeCell;

export type Notebook = {
	slug: string;
	file: string;
	brief: string;
	title: Bilingual;
	cells: Cell[];
};

export type SymbolKind = 'function' | 'class' | 'method' | 'property' | 'constant';
export type SourceSymbol = {
	id: string;
	name: string;
	kind: SymbolKind;
	line: number;
	doc: Bilingual | null;
};
export type Segment = { start: number; end: number; symbol: string | null };
export type FileGroup = 'package' | 'script' | 'test';
export type SourceFile = {
	slug: string;
	path: string;
	group: FileGroup;
	summary: Bilingual;
	doc: Bilingual;
	symbols: SourceSymbol[];
	segments: Segment[];
	lines: Line[];
};

/** İki dilli metnin etkin dildeki karşılığı. */
export const pick = (text: Bilingual): string => text[getLocale()];

/** "2. AEU zinciri ve T1" -> "AEU zinciri ve T1". Sıra numarası büyük rakam olarak ayrıca gösterilir. */
export const plainTitle = (title: string): string => title.replace(/^\d+\.\s*/, '');

/** Bir satırın düz metni. */
export const lineText = (line: Line): string =>
	line.map((t) => (typeof t === 'string' ? t : t[1])).join('');

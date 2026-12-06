// Kod görüntüleyicinin küçük özeti: gezinme ve dizin sayfası bunu kullanır.
// Büyük dosyalar (notebooks.json, source.json) yalnız kendi sayfalarında yüklenir.
import index from '../../../../data/code-index.json';
import type { Bilingual, FileGroup } from './types';

export type NotebookEntry = {
	slug: string;
	file: string;
	brief: string;
	title: Bilingual;
	code_cells: number;
	figures: number;
};
export type FileEntry = {
	slug: string;
	path: string;
	group: FileGroup;
	summary: Bilingual;
	lines: number;
	definitions: number;
};

export const notebookIndex = index.notebooks as NotebookEntry[];
export const fileIndex = index.files as FileEntry[];

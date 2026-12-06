// Python kaynak dosyalarının tam içeriği (belirteçler, tanımlar, açıklamalar).
import data from '../../../../data/source.json';
import type { SourceFile } from './types';

export const sources = data.files as unknown as SourceFile[];

// data/ klasörü (math/export.py çıktısı) sayılar için tek doğruluk kaynağıdır.
// JSON dosyaları yapıya gömülür. Çevrim dışı sürümde fetch kullanılamaz.
import tonnetz from '../../../data/tonnetz.json';
import cycles from '../../../data/cycles.json';
import chain from '../../../data/chain.json';
import aeu from '../../../data/aeu.json';
import diameter from '../../../data/diameter.json';
import makams from '../../../data/makams.json';

export type TetKey = keyof typeof tonnetz;
export type MakamKey = keyof typeof makams.makams;

export { tonnetz, cycles, chain, aeu, diameter, makams };

"""Arel-Ezgi-Uzdilek (AEU) sisteminin 24 perdesi: adlar, koma değerleri ve beşli zincirindeki yeri.

Tablo elle yazılmış kaynak verisidir, hesap çıktısı değildir. Kaynaklar AEU_SOURCES içindedir.
Koma değerleri kaba çargâh perdesinden ölçülür (53 bölünmeli sistemde perde numarası).
"""

from __future__ import annotations

from .chain import chain, chain_index
from .core import Tonnetz

AEU_N = 53
AEU_LENGTH = 24
# Çargâhtan 11 tam beşli ve 12 tam dörtlü: zincir çargâhın 12 beşli altında başlar.
AEU_K0 = -12

AEU_SOURCES = (
    {
        "id": "yilmaz-2020",
        "citation": "K. Yılmaz, “Arel-Ezgi-Uzdilek ses sistemi üzerine”, Rast Müzikoloji Dergisi 8(1), "
        "2020, s. 2348-2365, DOI 10.12975/pp2348-2365.",
        "url": "https://dergipark.org.tr/tr/download/article-file/1355125",
        "supports": "24 perde, çargâh perdesinden tize doğru 11 tam beşli ve 12 tam dörtlü alınarak elde edilir.",
    },
    {
        "id": "wikipedia-turkish-makam",
        "citation": "Wikipedia, “Turkish makam”, perde tablosu (6 Aralık 2026'da okundu).",
        "url": "https://en.wikipedia.org/wiki/Turkish_makam",
        "supports": "Perde adları ve kaba çargâhtan koma değerleri.",
    },
)

# (perde adı, kaba çargâhtan koma). Kaynak: wikipedia-turkish-makam.
AEU_PERDES_53 = (
    ("Kaba Çargâh", 0),
    ("Kaba Nîm Hicaz", 4),
    ("Kaba Hicaz", 5),
    ("Kaba Dik Hicaz", 8),
    ("Yegâh", 9),
    ("Kaba Nîm Hisar", 13),
    ("Kaba Hisar", 14),
    ("Kaba Dik Hisar", 17),
    ("Hüseynî Aşîran", 18),
    ("Acem Aşîran", 22),
    ("Dik Acem Aşîran", 23),
    ("Irak", 26),
    ("Geveşt", 27),
    ("Dik Geveşt", 30),
    ("Rast", 31),
    ("Nîm Zirgüle", 35),
    ("Zirgüle", 36),
    ("Dik Zirgüle", 39),
    ("Dügâh", 40),
    ("Kürdî", 44),
    ("Dik Kürdî", 45),
    ("Segâh", 48),
    ("Bûselik", 49),
    ("Dik Bûselik", 52),
)

# Tablonun 25. satırı: kaba çargâhın bir oktav üstü.
AEU_OCTAVE_PERDE = "Çargâh"


def aeu_pitches() -> list[int]:
    """Kaynak tablosundaki 24 perdenin perde sınıfları (küçükten büyüğe)."""
    return sorted(commas % AEU_N for _, commas in AEU_PERDES_53)


def perde_class(name: str) -> int:
    """Adı verilen perdenin perde sınıfı. Çargâh, kaba çargâhla aynı sınıftadır."""
    if name == AEU_OCTAVE_PERDE:
        return 0
    for perde, commas in AEU_PERDES_53:
        if perde == name:
            return commas % AEU_N
    raise KeyError(f"AEU tablosunda böyle bir perde yok: {name}")


def aeu_chain(t: Tonnetz) -> list[int]:
    """AEU zinciri: AEU_K0 konumundan başlayan AEU_LENGTH ardışık beşli (zincir sırasıyla)."""
    return chain(t, AEU_LENGTH, AEU_K0)


def aeu_table(t: Tonnetz) -> list[dict]:
    """Her perde için ad, koma değeri ve çargâha göre işaretli zincir konumu."""
    rows = []
    for name, commas in AEU_PERDES_53:
        k = chain_index(t, commas)
        rows.append({"name": name, "commas": commas, "chain_index": k - t.N if k > t.N // 2 else k})
    return rows

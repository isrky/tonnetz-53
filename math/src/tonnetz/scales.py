"""Makam dizileri: perde kümesi, içerdiği akorlar, ağ üzerindeki şekil."""

from __future__ import annotations

from .aeu import perde_class
from .chain import chain_index
from .core import Tonnetz

# Aralık simgeleri (53-TET'te koma): proje belgesi, bölüm 3.1. A: artık ikili.
INTERVALS_53 = {"F": 1, "B": 4, "S": 5, "K": 8, "T": 9, "A": 12}

# [VARSAYIM] V2: kaynaktan doğrulanacak. Proje belgesi, bölüm 4.4.
# tonic: dizinin karar perdesi (AEU perde adı). Çargâh ve Rast dizileri kendi adlarını taşıyan
# perdede, öbür diziler dügâh perdesinde karar verir.
MAKAMS_53 = {
    "cargah": {"name": "Çargâh", "steps": "T T B T T T B", "tonic": "Çargâh"},
    "buselik": {"name": "Bûselik", "steps": "T B T T B T T", "tonic": "Dügâh"},
    "kurdi": {"name": "Kürdî", "steps": "B T T T B T T", "tonic": "Dügâh"},
    "rast": {"name": "Rast", "steps": "T K S T T K S", "tonic": "Rast"},
    "ussak": {"name": "Uşşak", "steps": "K S T T B T T", "tonic": "Dügâh"},
    # Yerinde hicaz dörtlüsü (S A S) ve nevâda rast beşlisi (T K S T). TDV İslâm Ansiklopedisi, "Hicaz".
    "hicaz": {"name": "Hicaz", "steps": "S A S T K S T", "tonic": "Dügâh"},
}


def parse_steps(symbols: str, table: dict[str, int] = INTERVALS_53) -> list[int]:
    """Aralık simgelerini adım sayılarına çevirir: "T T B" -> [9, 9, 4]."""
    return [table[s] for s in symbols.split()]


def makam_tonic(key: str) -> int:
    """Bir makam dizisinin karar perdesinin perde sınıfı (AEU tablosundan)."""
    return perde_class(MAKAMS_53[key]["tonic"])


def scale(t: Tonnetz, tonic: int, steps: list[int]) -> list[int]:
    """Karar perdesinden başlayıp adımları toplayarak dizinin perdelerini verir.

    Adımların toplamı N olmalıdır (dizi oktavda kapanır). Oktav perdesi yinelenmez.
    """
    if sum(steps) != t.N:
        raise ValueError(f"Adımların toplamı {sum(steps)}, N={t.N} olmalı.")
    out, x = [], tonic
    for s in steps:
        out.append(x % t.N)
        x += s
    return out


def canonical_shape(t: Tonnetz, pitch_set) -> tuple[int, ...]:
    """Kümenin öteleme (x -> x + c) ve yansıma (x -> -x) altındaki kanonik biçimi.

    İkisi de Tonnetz grafının simetrisidir. Yansıma majör ile minörü yer değiştirir.
    Aynı kanonik biçime sahip iki küme ağ üzerinde aynı şekli verir.
    """
    N = t.N
    s = {p % N for p in pitch_set}
    best = None
    for sign in (1, -1):
        for p in s:
            cand = tuple(sorted((sign * (q - p)) % N for q in s))
            if best is None or cand < best:
                best = cand
    return best


def is_translate(t: Tonnetz, s1, s2) -> bool:
    """s2 kümesi, s1 kümesinin bir ötelemesi mi?"""
    N = t.N
    a, b = {p % N for p in s1}, {p % N for p in s2}
    return any({(p + c) % N for p in a} == b for c in range(N))


def analyze(t: Tonnetz, tonic: int, steps: list[int]) -> dict:
    """Bir dizinin ağ üzerindeki çözümlemesi.

    Perdeleri, içerdiği akorları ve kenarları, bağlantılı bileşenleri, beşli zincirinde
    kapladığı yayın uzunluğunu ve kanonik biçimini verir.
    """
    pitches = scale(t, tonic, steps)
    chords = t.chords_within(pitches)
    ks = [chain_index(t, p) for p in pitches]
    # Zincirde kapladığı en kısa yay (dairesel): N - en büyük boşluk + 1 perde.
    sk = sorted(ks)
    gaps = [(sk[(i + 1) % len(sk)] - sk[i]) % t.N for i in range(len(sk))]
    return {
        "tonic": tonic % t.N,
        "steps": steps,
        "pitches": pitches,
        "chain_indices": ks,
        "chain_arc_length": t.N - max(gaps) + 1,
        "chords": [{"kind": c.kind, "root": c.root} for c in chords],
        "major_count": sum(c.kind == "M" for c in chords),
        "minor_count": sum(c.kind == "m" for c in chords),
        "edges": [list(e) for e in t.edges_within(pitches)],
        "node_components": t.node_components(pitches),
        "chord_components": [
            [{"kind": c.kind, "root": c.root} for c in comp] for comp in t.chord_components(chords)
        ],
        "shape": list(canonical_shape(t, pitches)),
    }

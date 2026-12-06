"""P, L, R dönüşümleri ve bileşimleri.

Bileşim kuralı: "PL", önce P, sonra L demektir. Kodda ve metinde aynı kural kullanılır.
"""

from __future__ import annotations

from .core import Chord, Tonnetz


def P(t: Tonnetz, c: Chord) -> Chord:
    """M(x) <-> m(x). Kök ve beşli ortak kalır."""
    return Chord("m" if c.kind == "M" else "M", c.root)


def L(t: Tonnetz, c: Chord) -> Chord:
    """M(x) <-> m(x + b). Üçlü ve beşli ortak kalır."""
    if c.kind == "M":
        return Chord("m", (c.root + t.b) % t.N)
    return Chord("M", (c.root - t.b) % t.N)


def R(t: Tonnetz, c: Chord) -> Chord:
    """M(x) <-> m(x - a). Kök ve üçlü ortak kalır."""
    if c.kind == "M":
        return Chord("m", (c.root - t.a) % t.N)
    return Chord("M", (c.root + t.a) % t.N)


OPS = {"P": P, "L": L, "R": R}


def apply(t: Tonnetz, word: str, c: Chord) -> Chord:
    """word içindeki harfleri soldan sağa sırayla uygular. apply(t, "PL", c) = L(P(c))."""
    for letter in word:
        c = OPS[letter](t, c)
    return c


def moving_step(t: Tonnetz, op: str) -> int:
    """Dönüşümde hareket eden tek sesin adım büyüklüğü (0 ile N/2 arasında)."""
    c = Chord("M", 0)
    d = OPS[op](t, c)
    (old,) = t.pitches(c) - t.pitches(d)
    (new,) = t.pitches(d) - t.pitches(c)
    diff = (new - old) % t.N
    return min(diff, t.N - diff)


def cycle(t: Tonnetz, word: str, start: Chord) -> list[Chord]:
    """start akorundan başlayıp word harflerini sırayla, dönerek uygular.

    Başlangıç akoruna (ve kelimenin başına) dönülene kadar uğranan akorları verir.
    """
    out = [start]
    c = start
    i = 0
    while True:
        c = OPS[word[i % len(word)]](t, c)
        i += 1
        if c == start and i % len(word) == 0:
            return out
        out.append(c)


def cycle_length(t: Tonnetz, word: str) -> int:
    """M(0) akorundan başlayan çevrimin uzunluğu (uğranan akor sayısı)."""
    return len(cycle(t, word, Chord("M", 0)))


def translation(t: Tonnetz, word: str) -> int:
    """İki harfli bileşimin majör akorlardaki ötelemesi: M(x) -> M(x + sonuç)."""
    c = apply(t, word, Chord("M", 0))
    if c.kind != "M":
        raise ValueError("Bileşim majör akoru majöre götürmüyor.")
    return c.root

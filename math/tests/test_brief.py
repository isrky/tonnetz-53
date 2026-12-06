"""Proje belgesindeki ([DOĞRULANDI]) her sayı için bir test. Bölüm numaraları o belgeye göredir."""

from math import gcd

import networkx as nx
import pytest

from tonnetz import (
    AEU_K0,
    AEU_LENGTH,
    AEU_PERDES_53,
    MAKAMS_53,
    TETS,
    Chord,
    L,
    P,
    R,
    Tonnetz,
    aeu_chain,
    aeu_pitches,
    aeu_table,
    apply,
    chain,
    chain_chords,
    chain_count_table,
    chain_index,
    chain_span,
    cycle,
    cycle_length,
    diameter,
    distances_from,
    formula_range,
    kernel_basis,
    makam_tonic,
    moving_step,
    parse_steps,
    perde_class,
    pitch_at,
    representatives,
    scale,
    translation,
)

# Proje belgesi, bölüm 4.2 tablosu: N -> ((a, b, a+b), (P, L, R adımı), (PL, PR, LR çevrimi))
TABLE = {
    12: ((3, 4, 7), (1, 1, 2), (6, 8, 24)),
    19: ((5, 6, 11), (1, 2, 3), (38, 38, 38)),
    31: ((8, 10, 18), (2, 3, 5), (62, 62, 62)),
    41: ((11, 13, 24), (2, 4, 6), (82, 82, 82)),
    53: ((14, 17, 31), (3, 5, 8), (106, 106, 106)),
}

T53 = Tonnetz.tet(53)


# --- 3.1, 3.2 -------------------------------------------------------------


def test_tets_match_table():
    assert set(TETS) == set(TABLE)


@pytest.mark.parametrize("N", TETS)
def test_intervals(N):
    t = Tonnetz.tet(N)
    assert (t.a, t.b, t.fifth) == TABLE[N][0]


def test_53_counts():
    assert len(T53.nodes) == 53
    assert len(T53.edges) == 159
    assert len(T53.triangles) == 106
    assert T53.pitches(T53.major(0)) == {0, 17, 31}
    assert T53.pitches(T53.minor(0)) == {0, 14, 31}


@pytest.mark.parametrize("N", TETS)
def test_euler_characteristic(N):
    t = Tonnetz.tet(N)
    assert len(t.edges) == 3 * N
    assert len(t.triangles) == 2 * N
    assert t.euler_characteristic == 0


@pytest.mark.parametrize("N", TETS)
def test_surface_is_closed(N):
    """Her kenar tam iki üçgene, her düğüm tam altı üçgene aittir."""
    t = Tonnetz.tet(N)
    for e in t.edges:
        assert sum(e <= tri for tri in t.triangles) == 2
    for x in t.nodes:
        assert sum(x in tri for tri in t.triangles) == 6
        assert len(t.neighbors(x)) == 6


@pytest.mark.parametrize("N", TETS)
def test_vertex_link_is_a_single_cycle(N):
    """Her düğümün çevresindeki altı üçgen tek bir halka oluşturur.

    Halka: düğümün altı komşusu, ortak üçgenle bağlanınca 6 uzunlukta tek bir çevrim verir.
    Bu koşul yüzeyin her düğümde disk gibi göründüğünü denetler (iki ayrı halka olsaydı
    düğüm bir sıkışma noktası olurdu).
    """
    t = Tonnetz.tet(N)
    for x in t.nodes:
        link = nx.Graph(tuple(tri - {x}) for tri in t.triangles if x in tri)
        assert set(link.nodes) == set(t.neighbors(x))
        assert link.number_of_edges() == 6
        assert all(d == 2 for _, d in link.degree)
        assert nx.is_connected(link)


def test_degenerate_parameters_rejected():
    with pytest.raises(ValueError):
        Tonnetz(12, 4, 4)  # a = b
    with pytest.raises(ValueError):
        Tonnetz(12, 2, 4)  # a + b = N/2
    with pytest.raises(ValueError):
        Tonnetz(12, 2, 8)  # ebob(a, b, N) > 1


# --- 3.3 ------------------------------------------------------------------


@pytest.mark.parametrize("N", TETS)
def test_plr_involutions_share_an_edge(N):
    t = Tonnetz.tet(N)
    for c in t.chords:
        for op in (P, L, R):
            d = op(t, c)
            assert d.kind != c.kind
            assert op(t, d) == c
            assert len(t.pitches(c) & t.pitches(d)) == 2
        assert len({P(t, c), L(t, c), R(t, c)}) == 3


def test_plr_53_definitions():
    for x in range(53):
        assert P(T53, Chord("M", x)) == Chord("m", x)
        assert L(T53, Chord("M", x)) == Chord("m", (x + 17) % 53)
        assert R(T53, Chord("M", x)) == Chord("m", (x - 14) % 53)
        assert R(T53, Chord("M", x)) == Chord("m", (x + 39) % 53)


@pytest.mark.parametrize("N", TETS)
def test_moving_steps(N):
    t = Tonnetz.tet(N)
    assert tuple(moving_step(t, op) for op in "PLR") == TABLE[N][1]


@pytest.mark.parametrize("N", range(5, 80))
def test_r_step_is_p_plus_l(N):
    try:
        t = Tonnetz.tet(N)
    except ValueError:
        pytest.skip("N için geçerli Tonnetz yok")
    assert moving_step(t, "R") == moving_step(t, "P") + moving_step(t, "L")


def test_compositions_53():
    # Önce soldaki uygulanır: PL = önce P, sonra L.
    assert apply(T53, "PL", Chord("M", 0)) == L(T53, P(T53, Chord("M", 0)))
    assert translation(T53, "PL") == (-17) % 53
    assert translation(T53, "PR") == 14
    assert translation(T53, "LR") == 31


# --- 3.4 ------------------------------------------------------------------


def test_chain_coordinate_53():
    assert gcd(31, 53) == 1
    assert chain_index(T53, 31) == 1
    assert chain_index(T53, 17) == (-8) % 53
    assert chain_index(T53, 14) == 9
    for k in range(53):
        x = (31 * k) % 53
        assert {chain_index(T53, p) for p in T53.pitches(T53.major(x))} == {
            k,
            (k - 8) % 53,
            (k + 1) % 53,
        }
        assert {chain_index(T53, p) for p in T53.pitches(T53.minor(x))} == {
            k,
            (k + 9) % 53,
            (k + 1) % 53,
        }
    assert chain_span(T53) == 9


# --- 4.1 ------------------------------------------------------------------


def test_aeu_chain_has_30_chords_for_every_k0():
    for k0 in range(53):
        cs = chain_chords(T53, 24, k0)
        assert len(chain(T53, 24, k0)) == 24
        assert sum(c.kind == "M" for c in cs) == 15
        assert sum(c.kind == "m" for c in cs) == 15


def test_t1_formula_range_53():
    table = chain_count_table(T53)
    assert all(r["k0_independent"] for r in table)
    for r in table:
        n = r["n"]
        if n < 9:
            assert r["total"] == 0
        elif n <= 45:
            assert r["total"] == 2 * (n - 9)
            assert r["major"] == r["minor"] == n - 9
        else:
            assert r["total"] > 2 * (n - 9)
    assert table[53]["total"] == 106
    assert formula_range(T53) == (9, 45)


def test_t1_twelve_tone_example():
    """12 bölünmede açıklık 4'tür. 7 beşlilik zincir (majör dizi) 3 majör ve 3 minör akor içerir."""
    t = Tonnetz.tet(12)
    span = chain_span(t)
    assert span == 4
    lo, hi = formula_range(t)
    assert (lo, hi) == (4, 9)
    table = chain_count_table(t)
    for n in range(lo, hi + 1):
        assert table[n]["k0_independent"]
        assert table[n]["total"] == 2 * (n - span)
    assert (table[7]["major"], table[7]["minor"]) == (3, 3)
    # k0 = -1 zinciri: fa, do, sol, re, la, mi, si. Do majör dizisi.
    assert sorted(chain(t, 7, -1)) == [0, 2, 4, 5, 7, 9, 11]


def test_aeu_table_is_the_chain_from_k0():
    """Kaynak tablosundaki 24 perde, çargâhın 12 beşli altından başlayan zincirle aynı kümedir."""
    assert len(AEU_PERDES_53) == AEU_LENGTH == 24
    commas = [c for _, c in AEU_PERDES_53]
    assert commas == sorted(set(commas))
    assert AEU_K0 == -12
    assert sorted(aeu_chain(T53)) == aeu_pitches() == commas
    # 11 tam beşli yukarı ve 12 tam dörtlü yukarı (dörtlü = oktav - beşli).
    fourth = 53 - T53.fifth
    built = {(T53.fifth * i) % 53 for i in range(12)} | {(fourth * i) % 53 for i in range(13)}
    assert built == set(commas)
    assert sorted(r["chain_index"] for r in aeu_table(T53)) == list(range(-12, 12))
    assert (perde_class("Çargâh"), perde_class("Rast"), perde_class("Dügâh")) == (0, 31, 40)
    # Rast çargâhın bir beşli, dügâh üç beşli üstündedir.
    assert chain_index(T53, perde_class("Rast")) == 1
    assert chain_index(T53, perde_class("Dügâh")) == 3


# --- 4.2 ------------------------------------------------------------------


@pytest.mark.parametrize("N", TETS)
def test_cycle_lengths_table(N):
    t = Tonnetz.tet(N)
    assert tuple(cycle_length(t, w) for w in ("PL", "PR", "LR")) == TABLE[N][2]


@pytest.mark.parametrize("N", range(5, 80))
def test_cycle_length_formula(N):
    try:
        t = Tonnetz.tet(N)
    except ValueError:
        pytest.skip("N için geçerli Tonnetz yok")
    assert cycle_length(t, "PL") == 2 * N // gcd(N, t.b)
    assert cycle_length(t, "PR") == 2 * N // gcd(N, t.a)
    assert cycle_length(t, "LR") == 2 * N // gcd(N, t.fifth)


def valid_triples(lo: int, hi: int):
    """lo <= N <= hi için kurulabilen bütün (N, a, b) Tonnetz'leri."""
    for N in range(lo, hi + 1):
        for a in range(1, N):
            for b in range(1, N):
                try:
                    yield Tonnetz(N, a, b)
                except ValueError:
                    continue


def test_cycle_length_formula_for_every_triple():
    """T2, yalnız en yakın aralıklarla değil, 5 <= N <= 40 için geçerli her (N, a, b) ile sınanır."""
    count = 0
    for t in valid_triples(5, 40):
        count += 1
        assert cycle_length(t, "PL") == 2 * t.N // gcd(t.N, t.b), t
        assert cycle_length(t, "PR") == 2 * t.N // gcd(t.N, t.a), t
        assert cycle_length(t, "LR") == 2 * t.N // gcd(t.N, t.fifth), t
    assert count == 14604


def test_cycle_is_hamiltonian_exactly_when_coprime():
    """Çevrim bütün akorları, öteleme adımı d ile N aralarında asalsa ve ancak o zaman dolaşır."""
    for t in valid_triples(5, 24):
        for word, d in (("PL", t.b), ("PR", t.a), ("LR", t.fifth)):
            assert (cycle_length(t, word) == 2 * t.N) == (gcd(t.N, d) == 1)


@pytest.mark.parametrize("N", [19, 31, 41, 53])
def test_prime_n_gives_hamiltonian_cycles(N):
    t = Tonnetz.tet(N)
    for w in ("PL", "PR", "LR"):
        cyc = cycle(t, w, Chord("M", 0))
        assert len(cyc) == len(set(cyc)) == 2 * N
        assert set(cyc) == set(t.chords)


def test_cycle_does_not_depend_on_start():
    t = Tonnetz.tet(12)
    for w in ("PL", "PR", "LR"):
        assert {len(cycle(t, w, c)) for c in t.chords} == {cycle_length(t, w)}


# --- 4.3 ------------------------------------------------------------------


@pytest.mark.parametrize("N,expected", [(12, 2), (19, 3), (31, 4), (41, 4), (53, 5)])
def test_diameter(N, expected):
    t = Tonnetz.tet(N)
    assert diameter(t) == expected
    g = nx.Graph(tuple(e) for e in t.edges)
    assert nx.diameter(g) == expected
    assert distances_from(t, 0) == [nx.shortest_path_length(g, 0, x) for x in range(N)]


@pytest.mark.parametrize("N", TETS)
def test_hexagonal_bound(N):
    d = diameter(Tonnetz.tet(N))
    assert N <= 3 * d * d + 3 * d + 1


# --- 4.4 ------------------------------------------------------------------


@pytest.mark.parametrize("key", MAKAMS_53)
def test_makam_steps_close_the_octave(key):
    steps = parse_steps(MAKAMS_53[key]["steps"])
    assert sum(steps) == 53
    assert len(set(scale(T53, makam_tonic(key), steps))) == 7


def test_makam_steps_match_document():
    assert parse_steps(MAKAMS_53["cargah"]["steps"]) == [9, 9, 4, 9, 9, 9, 4]
    assert parse_steps(MAKAMS_53["buselik"]["steps"]) == [9, 4, 9, 9, 4, 9, 9]
    assert parse_steps(MAKAMS_53["kurdi"]["steps"]) == [4, 9, 9, 9, 4, 9, 9]
    assert parse_steps(MAKAMS_53["rast"]["steps"]) == [9, 8, 5, 9, 9, 8, 5]
    assert parse_steps(MAKAMS_53["ussak"]["steps"]) == [8, 5, 9, 9, 4, 9, 9]
    assert parse_steps(MAKAMS_53["hicaz"]["steps"]) == [5, 12, 5, 9, 8, 5, 9]


def test_hicaz_is_hicaz_tetrachord_plus_rast_pentachord():
    steps = parse_steps(MAKAMS_53["hicaz"]["steps"])
    assert sum(steps[:3]) == 22  # hicaz dörtlüsü: tam dörtlü
    assert steps[3:] == parse_steps(MAKAMS_53["rast"]["steps"])[:4]  # rast beşlisi
    assert sum(steps[3:]) == 31


def test_makams_start_on_their_tonic_and_stay_within_aeu():
    aeu = set(aeu_pitches())
    tonics = {k: makam_tonic(k) for k in MAKAMS_53}
    assert tonics == {"cargah": 0, "buselik": 40, "kurdi": 40, "rast": 31, "ussak": 40, "hicaz": 40}
    for key, m in MAKAMS_53.items():
        pitches = scale(T53, tonics[key], parse_steps(m["steps"]))
        assert pitches[0] == tonics[key]
        assert set(pitches) <= aeu, key
    # Bu yerleşimde Çargâh ve Bûselik dizileri aynı yedi perdeden oluşur.
    assert set(scale(T53, 0, parse_steps(MAKAMS_53["cargah"]["steps"]))) == set(
        scale(T53, 40, parse_steps(MAKAMS_53["buselik"]["steps"]))
    )


# --- kafes ----------------------------------------------------------------


@pytest.mark.parametrize("N", TETS)
def test_lattice(N):
    t = Tonnetz.tet(N)
    v1, v2 = kernel_basis(t)
    assert pitch_at(t, *v1) == 0 and pitch_at(t, *v2) == 0
    assert v1[0] * v2[1] - v1[1] * v2[0] == N
    reps = representatives(t)
    assert [pitch_at(t, i, j) for i, j in reps] == list(range(N))
    # Kafeste (i, j), (i+1, j), (i, j+1) majör, (i, j), (i+1, j), (i+1, j-1) minör üçgendir.
    x = pitch_at(t, 2, 3)
    assert {x, pitch_at(t, 3, 3), pitch_at(t, 2, 4)} == t.pitches(t.major(x))
    assert {x, pitch_at(t, 3, 3), pitch_at(t, 3, 2)} == t.pitches(t.minor(x))


# --- 4.1 ve 4.4: bölge ve makam bulguları (V1 ve V2 altında) ---------------


def test_aeu_region_is_connected():
    for k0 in range(53):
        pitches = chain(T53, 24, k0)
        assert len(T53.node_components(pitches)) == 1
        assert len(T53.chord_components(chain_chords(T53, 24, k0))) == 1


def test_makam_chord_counts_and_shapes():
    from tonnetz import analyze, canonical_shape

    info = {k: analyze(T53, makam_tonic(k), parse_steps(m["steps"])) for k, m in MAKAMS_53.items()}
    counts = {k: (v["major_count"], v["minor_count"]) for k, v in info.items()}
    assert counts == {
        "cargah": (0, 0),
        "buselik": (0, 0),
        "kurdi": (0, 0),
        "rast": (2, 1),
        "ussak": (1, 0),
        "hicaz": (2, 2),
    }
    for k in ("cargah", "buselik", "kurdi"):
        assert info[k]["chain_arc_length"] == 7
    assert info["hicaz"]["chain_arc_length"] == 17
    assert all(v["chain_arc_length"] <= 24 for v in info.values())
    # Akor sayıları ve şekil ötelemeden etkilenmez: karar perdesi 0 alınınca da aynıdır.
    for k, m in MAKAMS_53.items():
        at_zero = analyze(T53, 0, parse_steps(m["steps"]))
        assert (at_zero["major_count"], at_zero["minor_count"]) == counts[k]
        assert at_zero["shape"] == info[k]["shape"]
    shapes = {k: canonical_shape(T53, v["pitches"]) for k, v in info.items()}
    assert shapes["cargah"] == shapes["buselik"] == shapes["kurdi"]
    assert len({shapes[k] for k in ("cargah", "rast", "ussak", "hicaz")}) == 4

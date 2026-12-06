"""Kod görüntüleyici dışa aktarımının (export_code.py) testleri."""

import json

import pytest

import export_code as ec

FILES = ec.load_sources()
SOURCE = ec.export_source(FILES)
NOTEBOOKS, IMAGES = ec.export_notebooks(FILES)
TARGETS = {f"{f['slug']}.{s['id']}" for f in SOURCE["files"] for s in f["symbols"]}


def refs(lines):
    return [t[2] for line in lines for t in line if not isinstance(t, str) and len(t) == 3]


@pytest.mark.parametrize("f", FILES, ids=lambda f: f["slug"])
def test_tokens_reproduce_source(f):
    exported = next(x for x in SOURCE["files"] if x["slug"] == f["slug"])
    assert ec.join_tokens(exported["lines"]) + "\n" == f["source"]


@pytest.mark.parametrize("f", SOURCE["files"], ids=lambda f: f["slug"])
def test_segments_cover_every_nonblank_line(f):
    covered = set()
    for seg in f["segments"]:
        span = set(range(seg["start"], seg["end"] + 1))
        assert not covered & span
        covered |= span
        assert seg["symbol"] is None or f"{f['slug']}.{seg['symbol']}" in TARGETS
    for number, line in enumerate(f["lines"], start=1):
        assert number in covered or not line


def test_every_reference_resolves():
    used = [r for f in SOURCE["files"] for r in refs(f["lines"])]
    used += [r for nb in NOTEBOOKS["notebooks"] for c in nb["cells"] if c["type"] == "code" for r in refs(c["lines"])]
    assert used
    assert set(used) <= TARGETS


def test_notebook_calls_link_to_package():
    nb = next(n for n in NOTEBOOKS["notebooks"] if n["slug"].startswith("02"))
    used = {r for c in nb["cells"] if c["type"] == "code" for r in refs(c["lines"])}
    assert {"chain.chain_chords", "chain.formula_range", "core.Tonnetz.node_components"} <= used


def test_package_symbols_have_both_languages():
    for f in SOURCE["files"]:
        assert f["doc"]["tr"] and f["doc"]["en"]
        if f["group"] != "package":
            continue
        for s in f["symbols"]:
            if s["kind"] != "constant" and not s["name"].startswith("_"):
                assert s["doc"] and s["doc"]["tr"] and s["doc"]["en"], s["id"]


def test_notebooks_are_complete():
    assert len(NOTEBOOKS["notebooks"]) == len(list(ec.NOTEBOOKS.glob("*.ipynb")))
    for nb in NOTEBOOKS["notebooks"]:
        assert nb["title"]["tr"] and nb["title"]["en"]
        previous = None
        for cell in nb["cells"]:
            if cell["type"] == "md":
                assert cell["html"]["tr"] and cell["html"]["en"]
            else:
                # Her kod hücresinden önce bir açıklama hücresi bulunur.
                assert previous == "md", (nb["slug"], cell["id"])
                assert ec.join_tokens(cell["lines"])
                for o in cell["outputs"]:
                    if o["type"] == "image":
                        assert o["file"] in IMAGES
                        assert o["alt"]["tr"] and o["alt"]["en"]
            previous = cell["type"]
        assert sum(c["type"] == "code" and c["setup"] for c in nb["cells"]) == 1


def test_missing_translation_stops_export(tmp_path, monkeypatch):
    for path in ec.NOTEBOOKS.glob("01-*"):
        (tmp_path / path.name).write_bytes(path.read_bytes())
    side = next(tmp_path.glob("*.en.json"))
    content = json.loads(side.read_text(encoding="utf-8"))
    content["cells"].pop(next(iter(content["cells"])))
    side.write_text(json.dumps(content), encoding="utf-8")
    monkeypatch.setattr(ec, "NOTEBOOKS", tmp_path)
    with pytest.raises(ec.ExportError):
        ec.export_notebooks(FILES)

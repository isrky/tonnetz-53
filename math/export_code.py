"""Sitedeki kod görüntüleyici için JSON üretir.

Çıktılar: ../data/notebooks.json, ../data/source.json, ../data/code-index.json ve
../data/notebooks/*.png.
Çalıştırma: uv run python export_code.py

Defterlerdeki açıklamalar (Türkçe) defterin kendi markdown hücreleridir. İngilizceleri
notebooks/<ad>.en.json dosyasındadır. İşlevlerin açıklamaları (Türkçe) docstring'lerdir.
İngilizceleri source.en.json dosyasındadır. Eksik bir açıklama varsa dışa aktarım durur.
"""

from __future__ import annotations

import ast
import base64
import builtins
import html
import io
import json
import keyword
import struct
import tokenize
from inspect import cleandoc
from pathlib import Path

import mistune

ROOT = Path(__file__).resolve().parent
DATA = ROOT.parent / "data"
NOTEBOOKS = ROOT / "notebooks"
SETUP_TAG = "kurulum"

# (kısa ad, yol, grup). Sıra sitedeki okuma sırasıdır.
FILES = [
    ("core", "src/tonnetz/core.py", "package"),
    ("plr", "src/tonnetz/plr.py", "package"),
    ("chain", "src/tonnetz/chain.py", "package"),
    ("graph", "src/tonnetz/graph.py", "package"),
    ("aeu", "src/tonnetz/aeu.py", "package"),
    ("scales", "src/tonnetz/scales.py", "package"),
    ("lattice", "src/tonnetz/lattice.py", "package"),
    ("plot", "src/tonnetz/plot.py", "package"),
    ("init", "src/tonnetz/__init__.py", "package"),
    ("export", "export.py", "script"),
    ("test_brief", "tests/test_brief.py", "test"),
]

BUILTINS = set(dir(builtins))
SKIP = {
    tokenize.ENCODING,
    tokenize.NEWLINE,
    tokenize.NL,
    tokenize.INDENT,
    tokenize.DEDENT,
    tokenize.ENDMARKER,
}
STRING_TYPES = {tokenize.STRING} | {
    getattr(tokenize, name)
    for name in ("FSTRING_START", "FSTRING_MIDDLE", "FSTRING_END")
    if hasattr(tokenize, name)
}

markdown = mistune.create_markdown(escape=True)


class ExportError(Exception):
    """Dışa aktarımı durduran eksik ya da tutarsız içerik."""


# --- açıklama metinleri ----------------------------------------------------


def plain_html(text: str) -> str:
    """Düz metni paragraflara böler (docstring'ler markdown olarak yorumlanmaz)."""
    paragraphs = [" ".join(p.split()) for p in cleandoc(text).split("\n\n")]
    return "".join(f"<p>{html.escape(p, quote=False)}</p>" for p in paragraphs if p)


def first_paragraph(text: str) -> str:
    return " ".join(cleandoc(text).split("\n\n")[0].split())


def heading_of(md: str) -> tuple[int, str] | None:
    """Markdown hücresinin ilk satırı başlıksa (düzey, metin) verir."""
    first = md.lstrip().split("\n", 1)[0]
    marks = len(first) - len(first.lstrip("#"))
    if 1 <= marks <= 3 and first[marks : marks + 1] == " ":
        return marks, first[marks:].strip()
    return None


# --- simgeler --------------------------------------------------------------


def docstring_positions(tree: ast.AST) -> set[tuple[int, int]]:
    out = set()
    for node in ast.walk(tree):
        if isinstance(node, (ast.Module, ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
            body = node.body
            if (
                body
                and isinstance(body[0], ast.Expr)
                and isinstance(body[0].value, ast.Constant)
                and isinstance(body[0].value.value, str)
            ):
                out.add((body[0].lineno, body[0].col_offset))
    return out


def symbols_of(source: str) -> list[dict]:
    """Dosyadaki tanımlar: işlevler, sınıflar, yöntemler ve üst düzey sabitler."""
    tree = ast.parse(source)
    lines = source.split("\n")
    out: list[dict] = []

    def start_of(node: ast.AST) -> int:
        start = min([node.lineno, *(d.lineno for d in getattr(node, "decorator_list", []))])
        # Hemen üstteki yorum satırları (aradaki boş satırlarla) tanıma aittir.
        top, i = start, start - 1
        while i >= 1:
            stripped = lines[i - 1].strip()
            if stripped.startswith("#"):
                top = i
            elif stripped:
                break
            i -= 1
        return top

    def add(node: ast.AST, name: str, kind: str, parent: str | None = None) -> None:
        doc = ast.get_docstring(node) if kind != "constant" else None
        out.append(
            {
                "id": f"{parent}.{name}" if parent else name,
                "name": name,
                "kind": kind,
                "line": node.lineno,
                "start": start_of(node),
                "end": node.end_lineno,
                "doc_tr": doc,
            }
        )

    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            add(node, node.name, "function")
        elif isinstance(node, ast.ClassDef):
            add(node, node.name, "class")
            for item in node.body:
                if isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    decorators = {ast.unparse(d) for d in item.decorator_list}
                    kind = "property" if decorators & {"property", "cached_property"} else "method"
                    add(item, item.name, kind, node.name)
        elif isinstance(node, ast.Assign) and len(node.targets) == 1:
            target = node.targets[0]
            if isinstance(target, ast.Name) and target.id != "__all__":
                add(node, target.id, "constant")
    return out


def segments_of(source: str, symbols: list[dict]) -> list[dict]:
    """Dosyayı ardışık satır aralıklarına böler. Her aralık en çok bir tanımla başlar."""
    lines = source.split("\n")
    total = len(lines) - 1 if lines[-1] == "" else len(lines)
    starts = sorted((s["start"], s["id"]) for s in symbols)
    bounds: list[tuple[int, str | None]] = []
    if not starts or starts[0][0] > 1:
        bounds.append((1, None))
    bounds += starts
    out = []
    for (start, symbol), nxt in zip(bounds, [*bounds[1:], (total + 1, None)]):
        end = nxt[0] - 1
        while end >= start and not lines[end - 1].strip():
            end -= 1
        if end >= start:
            out.append({"start": start, "end": end, "symbol": symbol})
    return out


# --- belirteçler -----------------------------------------------------------


def tokenize_lines(
    source: str,
    names: dict[str, str],
    methods: dict[str, str],
    own_lines: dict[str, int] | None = None,
) -> list[list]:
    """Kaynağı satır satır belirteç listesine çevirir.

    Belirteç: düz metin için dize, aksi hâlde [tür, metin] ya da [tür, metin, hedef].
    Türler: k anahtar sözcük, d tanımlanan ad, b yerleşik ad, n ad, s dize, t docstring,
    m sayı, c yorum, o işleç. Belirteçlerin metinleri birleştirilince satır aynen geri gelir.
    """
    lines = source.split("\n")
    if lines and lines[-1] == "":
        lines.pop()
    spans: list[list[tuple[int, int, str, str | None]]] = [[] for _ in lines]
    docs = docstring_positions(ast.parse(source))
    previous = ""
    for tok in tokenize.generate_tokens(io.StringIO(source).readline):
        if tok.type in SKIP:
            continue
        ref = None
        if tok.type == tokenize.NAME:
            if keyword.iskeyword(tok.string):
                kind = "k"
            elif previous in ("def", "class"):
                kind = "d"
            elif previous == ".":
                kind, ref = "n", methods.get(tok.string)
            elif tok.string in names:
                kind, ref = "n", names[tok.string]
            elif tok.string in BUILTINS:
                kind = "b"
            else:
                kind = "n"
            if ref and own_lines and own_lines.get(ref) == tok.start[0]:
                ref = None
        elif tok.type in STRING_TYPES:
            kind = "t" if tok.start in docs else "s"
        elif tok.type == tokenize.NUMBER:
            kind = "m"
        elif tok.type == tokenize.COMMENT:
            kind = "c"
        elif tok.type == tokenize.OP:
            kind = "o"
        else:
            kind = ""
        previous = tok.string
        (srow, scol), (erow, ecol) = tok.start, tok.end
        for row in range(srow, min(erow, len(lines)) + 1):
            a = scol if row == srow else 0
            b = ecol if row == erow else len(lines[row - 1])
            if b > a:
                spans[row - 1].append((a, b, kind, ref))
    out = []
    for text, row in zip(lines, spans):
        tokens: list = []
        at = 0
        for a, b, kind, ref in sorted(row):
            a = max(a, at)
            if b <= a:
                continue
            if a > at:
                tokens.append(text[at:a])
            piece = text[a:b]
            if not kind:
                tokens.append(piece)
            elif ref:
                tokens.append([kind, piece, ref])
            else:
                tokens.append([kind, piece])
            at = b
        if at < len(text):
            tokens.append(text[at:])
        out.append(tokens)
    return out


def join_tokens(lines: list[list]) -> str:
    return "\n".join("".join(t if isinstance(t, str) else t[1] for t in line) for line in lines)


# --- kaynak dosyaları ------------------------------------------------------


def load_sources() -> list[dict]:
    files = []
    for slug, path, group in FILES:
        source = (ROOT / path).read_text(encoding="utf-8")
        files.append(
            {
                "slug": slug,
                "path": path,
                "group": group,
                "source": source,
                "symbols": symbols_of(source),
                "doc_tr": ast.get_docstring(ast.parse(source)),
            }
        )
    return files


def reference_maps(files: list[dict]) -> tuple[dict[str, str], dict[str, str]]:
    """Paket genelinde tek anlamı olan adlar ve yöntem adları -> "dosya.tanım"."""
    names: dict[str, list[str]] = {}
    methods: dict[str, list[str]] = {}
    for f in files:
        if f["group"] != "package":
            continue
        for s in f["symbols"]:
            target = methods if "." in s["id"] else names
            if not s["name"].startswith("__"):
                target.setdefault(s["name"], []).append(f"{f['slug']}.{s['id']}")
    unique = lambda table: {k: v[0] for k, v in table.items() if len(v) == 1}  # noqa: E731
    return unique(names), unique(methods)


def export_source(files: list[dict] | None = None) -> dict:
    files = files or load_sources()
    english = json.loads((ROOT / "source.en.json").read_text(encoding="utf-8"))
    names, methods = reference_maps(files)
    known = {f["slug"] for f in files} | {f"{f['slug']}.{s['id']}" for f in files for s in f["symbols"]}
    orphans = sorted(set(english) - known)
    if orphans:
        raise ExportError(f"source.en.json içinde karşılığı olmayan anahtarlar: {orphans}")
    out = []
    for f in files:
        slug = f["slug"]
        if not f["doc_tr"] or slug not in english:
            raise ExportError(f"{f['path']}: dosya açıklaması iki dilde de gerekli.")
        local = {s["name"]: f"{slug}.{s['id']}" for s in f["symbols"] if "." not in s["id"]}
        own_lines = {f"{slug}.{s['id']}": s["line"] for s in f["symbols"]}
        symbols = []
        for s in f["symbols"]:
            key = f"{slug}.{s['id']}"
            required = (
                f["group"] == "package" and s["kind"] != "constant" and not s["name"].startswith("_")
            )
            if required and not (s["doc_tr"] and key in english):
                raise ExportError(f"{key}: açıklama iki dilde de gerekli.")
            doc = None
            if s["doc_tr"] and key in english:
                doc = {"tr": plain_html(s["doc_tr"]), "en": plain_html(english[key])}
            symbols.append(
                {"id": s["id"], "name": s["name"], "kind": s["kind"], "line": s["line"], "doc": doc}
            )
        out.append(
            {
                "slug": slug,
                "path": f"math/{f['path']}",
                "group": f["group"],
                "summary": {"tr": first_paragraph(f["doc_tr"]), "en": first_paragraph(english[slug])},
                "doc": {"tr": plain_html(f["doc_tr"]), "en": plain_html(english[slug])},
                "symbols": symbols,
                "segments": segments_of(f["source"], f["symbols"]),
                "lines": tokenize_lines(f["source"], {**names, **local}, methods, own_lines),
            }
        )
    return {"generated_by": "math/export_code.py", "files": out}


# --- defterler -------------------------------------------------------------


def png_size(data: bytes) -> tuple[int, int]:
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ExportError("PNG olmayan şekil çıktısı.")
    return struct.unpack(">II", data[16:24])


def export_notebook(path: Path, names: dict[str, str], methods: dict[str, str]) -> tuple[dict, dict]:
    """Bir defteri ve şekil dosyalarını (ad -> bayt) verir."""
    slug = path.stem
    nb = json.loads(path.read_text(encoding="utf-8"))
    side = json.loads(path.with_suffix(".en.json").read_text(encoding="utf-8"))
    english, alts = side["cells"], side.get("alt", {})
    cells, images = [], {}
    seen_md, seen_alt = set(), set()
    title = None
    for cell in nb["cells"]:
        cid = cell.get("id")
        if not cid:
            raise ExportError(f"{slug}: kimliği olmayan hücre.")
        text = "".join(cell["source"])
        if cell["cell_type"] == "markdown":
            if cid not in english:
                raise ExportError(f"{slug}: {cid} hücresinin İngilizcesi yok.")
            seen_md.add(cid)
            head_tr, head_en = heading_of(text), heading_of(english[cid])
            # Başlık satırı ayrı verilir, gövde başlıksız işlenir.
            body = lambda md, head: markdown(md.lstrip().split("\n", 1)[-1] if head else md)  # noqa: E731
            item = {
                "id": cid,
                "type": "md",
                "html": {"tr": body(text, head_tr), "en": body(english[cid], head_en)},
            }
            if head_tr:
                if not head_en or head_en[0] != head_tr[0]:
                    raise ExportError(f"{slug}: {cid} hücresinde başlık düzeyi iki dilde farklı.")
                item["heading"] = {"level": head_tr[0], "tr": head_tr[1], "en": head_en[1]}
                if head_tr[0] == 1 and title is None:
                    title = {"tr": head_tr[1], "en": head_en[1]}
            cells.append(item)
            continue
        if cell["cell_type"] != "code":
            continue
        if cell.get("execution_count") is None:
            raise ExportError(f"{slug}: {cid} hücresi çalıştırılmamış. Önce defteri çalıştırın.")
        outputs: list[dict] = []
        figure = 0
        for o in cell.get("outputs", []):
            if o["output_type"] == "stream":
                chunk = "".join(o["text"])
                if outputs and outputs[-1]["type"] == "text":
                    outputs[-1]["text"] += chunk
                else:
                    outputs.append({"type": "text", "text": chunk})
            elif o["output_type"] in ("display_data", "execute_result"):
                data = o.get("data", {})
                if "image/png" in data:
                    try:
                        alt = alts[cid][figure]
                    except (KeyError, IndexError):
                        raise ExportError(f"{slug}: {cid} hücresindeki şeklin alt metni yok.") from None
                    figure += 1
                    seen_alt.add(cid)
                    raw = base64.b64decode(data["image/png"])
                    name = f"{slug}-{len(images) + 1}.png"
                    images[name] = raw
                    width, height = png_size(raw)
                    outputs.append(
                        {"type": "image", "file": name, "width": width, "height": height, "alt": alt}
                    )
                elif "text/plain" in data:
                    outputs.append({"type": "text", "text": "".join(data["text/plain"]) + "\n"})
            else:
                raise ExportError(f"{slug}: {cid} hücresi hata çıktısı içeriyor.")
        if figure != len(alts.get(cid, [])):
            raise ExportError(f"{slug}: {cid} hücresinde alt metin sayısı şekil sayısına eşit değil.")
        cells.append(
            {
                "id": cid,
                "type": "code",
                "n": cell["execution_count"],
                "setup": SETUP_TAG in cell.get("metadata", {}).get("tags", []),
                "lines": tokenize_lines(text, names, methods),
                "outputs": outputs,
            }
        )
    orphans = sorted((set(english) - seen_md) | (set(alts) - seen_alt))
    if orphans:
        raise ExportError(f"{slug}.en.json içinde karşılığı olmayan kimlikler: {orphans}")
    brief = nb["metadata"].get("tonnetz", {}).get("brief")
    if not title or not brief:
        raise ExportError(f"{slug}: başlık ya da proje belgesi bölümü eksik.")
    return {"slug": slug, "file": f"math/notebooks/{path.name}", "brief": brief, "title": title, "cells": cells}, images


def export_notebooks(files: list[dict] | None = None) -> tuple[dict, dict[str, bytes]]:
    names, methods = reference_maps(files or load_sources())
    notebooks, images = [], {}
    for path in sorted(NOTEBOOKS.glob("*.ipynb")):
        nb, imgs = export_notebook(path, names, methods)
        notebooks.append(nb)
        images.update(imgs)
    return {"generated_by": "math/export_code.py", "notebooks": notebooks}, images


def export_index(source: dict, notebooks: dict) -> dict:
    """Gezinme ve dizin sayfası için küçük özet (büyük dosyalar yalnız kendi sayfalarında yüklenir)."""
    return {
        "generated_by": "math/export_code.py",
        "notebooks": [
            {
                "slug": nb["slug"],
                "file": nb["file"],
                "brief": nb["brief"],
                "title": nb["title"],
                "code_cells": sum(c["type"] == "code" for c in nb["cells"]),
                "figures": sum(
                    o["type"] == "image" for c in nb["cells"] if c["type"] == "code" for o in c["outputs"]
                ),
            }
            for nb in notebooks["notebooks"]
        ],
        "files": [
            {
                "slug": f["slug"],
                "path": f["path"],
                "group": f["group"],
                "summary": f["summary"],
                "lines": len(f["lines"]),
                "definitions": sum(s["kind"] != "constant" for s in f["symbols"]),
            }
            for f in source["files"]
        ],
    }


def main() -> None:
    files = load_sources()
    source = export_source(files)
    notebooks, images = export_notebooks(files)
    figures = DATA / "notebooks"
    figures.mkdir(parents=True, exist_ok=True)
    for old in figures.glob("*.png"):
        old.unlink()
    for name, raw in images.items():
        (figures / name).write_bytes(raw)
    outputs = {
        "source.json": source,
        "notebooks.json": notebooks,
        "code-index.json": export_index(source, notebooks),
    }
    for name, content in outputs.items():
        path = DATA / name
        path.write_text(json.dumps(content, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        print(f"yazıldı: {path.relative_to(DATA.parent)}")
    print(f"yazıldı: data/notebooks/ ({len(images)} şekil)")


if __name__ == "__main__":
    main()

"""
_weelib.py — shared helpers for the WEE V2 toolkit (standard library only).

Imported by every toolkit script installed in <project>/docs/11-scripts/.
Provides: frontmatter parsing, markdown table read/write, docs-root discovery,
token estimation, logging and safe file writes.
"""
from __future__ import annotations

import datetime as _dt
import hashlib
import json
import os
import pathlib
import re
import sys

TOOLKIT_VERSION = "2.0.0"
VALID_OWNERS = {
    "wee-bootstrap", "wee-codebase-intelligence", "wee-cross-layer-validation", "wee-plan",
    "wee-execute", "wee-system-architecture", "wee-backend-database", "wee-seo-engineering",
    "wee-design-system", "wee-performance-quality", "wee-issue-management", "project",
}
LOAD_LEVELS = {"L1", "L2", "L3"}
FM_RE = re.compile(r"\A---\s*\n(.*?)\n---\s*\n", re.S)


def log(msg: str) -> None:
    print(f"[wee] {msg}", file=sys.stderr)


def die(msg: str, code: int = 1) -> None:
    log(f"ERROR: {msg}")
    sys.exit(code)


def today() -> str:
    return _dt.date.today().isoformat()


def find_docs_root(start: str | None = None) -> pathlib.Path:
    """Return the docs/ folder that contains 00-control-center (walks up from start/cwd)."""
    p = pathlib.Path(start or os.getcwd()).resolve()
    candidates = [p] + list(p.parents)
    for c in candidates:
        if (c / "00-control-center").is_dir():
            return c
        if (c / "docs" / "00-control-center").is_dir():
            return c / "docs"
    die("docs/00-control-center not found — run the wee-bootstrap skill first (or pass --docs).")
    raise SystemExit  # for type checkers


def parse_frontmatter(text: str) -> tuple[dict, str]:
    """Minimal YAML subset: key: value, key: [a, b]. Returns (meta, body)."""
    m = FM_RE.match(text)
    if not m:
        return {}, text
    meta: dict = {}
    for line in m.group(1).splitlines():
        if not line.strip() or line.strip().startswith("#") or ":" not in line:
            continue
        k, v = line.split(":", 1)
        v = v.split(" #")[0].strip()
        if v.startswith("[") and v.endswith("]"):
            meta[k.strip()] = [x.strip().strip("'\"") for x in v[1:-1].split(",") if x.strip()]
        else:
            meta[k.strip()] = v.strip("'\"")
    return meta, text[m.end():]


def render_frontmatter(meta: dict) -> str:
    lines = ["---"]
    for k, v in meta.items():
        lines.append(f"{k}: [{', '.join(v)}]" if isinstance(v, list) else f"{k}: {v}")
    lines.append("---")
    return "\n".join(lines) + "\n"


def iter_docs(docs: pathlib.Path):
    """Yield markdown docs, skipping archives and the toolkit folder."""
    for p in sorted(docs.rglob("*.md")):
        rel = p.relative_to(docs).as_posix()
        if rel.startswith(("_v1-archive/", "11-scripts/")) or "/node_modules/" in rel:
            continue
        yield p


def est_tokens(text: str) -> int:
    """Rough token estimate (~4 chars/token for English/markdown). Good enough for budgeting."""
    return max(1, round(len(text) / 4))


def sha(text: str) -> str:
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]


# ---------- markdown tables ----------
def _cells(line: str) -> list[str]:
    s = line.strip()
    if s.startswith("|"):
        s = s[1:]
    if s.endswith("|"):
        s = s[:-1]
    return [c.strip() for c in s.split("|")]


def read_table(text: str, first_header: str) -> tuple[list[str], list[dict], tuple[int, int]]:
    """Find the first table whose first header cell == first_header. Returns (headers, rows, (start,end) line idx)."""
    lines = text.splitlines()
    for i, line in enumerate(lines):
        if line.strip().startswith("|"):
            hdr = _cells(line)
            if hdr and hdr[0].lower() == first_header.lower() and i + 1 < len(lines) and set(lines[i + 1].replace("|", "").strip()) <= set("-: "):
                rows, j = [], i + 2
                while j < len(lines) and lines[j].strip().startswith("|"):
                    c = _cells(lines[j])
                    c += [""] * (len(hdr) - len(c))
                    rows.append(dict(zip(hdr, c[: len(hdr)])))
                    j += 1
                return hdr, rows, (i, j)
    return [], [], (-1, -1)


def write_table(text: str, first_header: str, headers: list[str], rows: list[dict]) -> str:
    """Replace the table identified by first_header (or append it) with the given rows."""
    block = ["| " + " | ".join(headers) + " |", "|" + "|".join("---" for _ in headers) + "|"]
    for r in rows:
        block.append("| " + " | ".join(str(r.get(h, "")).replace("|", "/") for h in headers) + " |")
    lines = text.splitlines()
    _, _, (s, e) = read_table(text, first_header)
    if s == -1:
        return text.rstrip() + "\n\n" + "\n".join(block) + "\n"
    return "\n".join(lines[:s] + block + lines[e:]) + "\n"


def write_text(path: pathlib.Path, text: str, *, overwrite: bool = True) -> bool:
    if path.exists() and not overwrite:
        log(f"SKIP {path} (exists)")
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    return True


def load_json(path: pathlib.Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        return default

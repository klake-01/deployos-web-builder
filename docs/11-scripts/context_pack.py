#!/usr/bin/env python3
"""
context_pack.py — progressive-disclosure loader for WEE project memory.

Level 1  (always):   L1 docs (control center) — project identity, status, active plan, current batch, next actions.
Level 2  (per task): ranks L2 docs by tags/purpose/path against the task text and selected layers;
                     prints the shortlist (paths + purpose) and, with --emit, their content within --budget.
Level 3  (explicit): never loaded automatically; listed with --level 3 so the agent can open one file on purpose.
Change detection:    --changed lists docs modified since the last --mark-read (content hashes in .wee-cache.json),
                     so unchanged documents are not reread.

Usage
  python context_pack.py                         # Level 1 pack
  python context_pack.py --task "new SEO landing page for chevet lamps" --layers seo,design-system
  python context_pack.py --task "..." --emit --budget 6000
  python context_pack.py --changed               # what changed since last session
  python context_pack.py --mark-read             # record current hashes (end of session)
  python context_pack.py --stats                 # token cost per level
Exit codes: 0 ok, 1 error.
"""
from __future__ import annotations

import argparse
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _weelib import est_tokens, find_docs_root, iter_docs, load_json, log, parse_frontmatter, sha, today  # noqa: E402

STOP = set("the a an and or for with into from this that these those your our new add build make create update "
           "page pages des les une pour avec dans sur est sont que qui the to of in on at by is be it as".split())
L1_ORDER = ["PROJECT_STATUS.md", "ACTIVE_PLAN.md", "CURRENT_BATCH.md", "NEXT_ACTIONS.md", "PROJECT_OVERVIEW.md",
            "WEE_OPERATING_GUIDE.md"]


SYNONYMS = {  # task vocabulary -> document vocabulary (keeps retrieval deterministic and cheap)
    "color": "tokens colors palette design", "colour": "tokens colors palette design", "font": "typography tokens",
    "button": "components button tokens", "card": "components card", "animation": "animation motion",
    "landing": "seo page patterns", "category": "seo patterns category inventory", "page": "patterns route",
    "speed": "performance vitals budgets", "slow": "performance vitals budgets", "lighthouse": "performance budgets",
    "database": "database schema migrations", "table": "database schema", "entity": "database schema api",
    "api": "api specification contracts endpoints", "endpoint": "api specification contracts",
    "login": "authentication auth security", "auth": "authentication security", "signup": "authentication",
    "test": "testing strategy e2e", "bug": "issues register", "broken": "issues register", "fix": "issues",
    "dashboard": "dashboard patterns backend", "language": "localization seo hreflang", "translate": "localization",
    "sitemap": "seo technical", "schema": "schema structured", "redirect": "seo technical routing",
    "deploy": "deployment architecture release", "cache": "caching architecture performance",
}


def words(text: str, expand: bool = False) -> set[str]:
    base = {w for w in re.findall(r"[a-zà-ÿ0-9]{3,}", text.lower()) if w not in STOP}
    if expand:
        for w in list(base):
            base |= set(SYNONYMS.get(w.rstrip("s"), "").split())
    return base


def collect(docs: pathlib.Path):
    out = []
    for p in iter_docs(docs):
        text = p.read_text(encoding="utf-8", errors="ignore")
        meta, body = parse_frontmatter(text)
        out.append({"path": p, "rel": p.relative_to(docs).as_posix(), "meta": meta, "body": body, "text": text})
    return out


def trim(body: str, max_lines: int) -> str:
    lines = [l for l in body.strip().splitlines()]
    if len(lines) <= max_lines:
        return "\n".join(lines)
    return "\n".join(lines[:max_lines]) + f"\n… ({len(lines) - max_lines} more lines — open the file if needed)"


def level1(items, max_lines: int) -> str:
    l1 = [d for d in items if d["meta"].get("load") == "L1"]
    l1.sort(key=lambda d: (L1_ORDER.index(d["path"].name) if d["path"].name in L1_ORDER else 99, d["rel"]))
    parts = [f"# WEE context pack — Level 1 ({today()})"]
    for d in l1:
        parts.append(f"\n## {d['rel']}\n{trim(d['body'], max_lines)}")
    return "\n".join(parts)


def score(d, task_words: set[str], layers: set[str]) -> float:
    meta = d["meta"]
    tags = {t.lower() for t in meta.get("tags", [])} if isinstance(meta.get("tags"), list) else set()
    s = 3 * len(task_words & tags)
    s += 2 * len(task_words & words(meta.get("purpose", "")))
    s += 1 * len(task_words & words(d["rel"].replace("-", " ").replace("_", " ").replace("/", " ")))
    if layers and (layer_of(d, layers) or tags & layers):
        s += 2.5
    return s


def layer_of(d, layers: set[str]):
    """Selected layer owning this doc: 'seo' matches owner wee-seo-engineering, 'architecture' wee-system-architecture."""
    owner = d["meta"].get("owner", "").replace("wee-", "")
    return next((l for l in layers if l == owner or l in owner.split("-") or owner.startswith(l)), None)


def level2(items, task: str, layers: set[str], top: int):
    tw = words(task, expand=True) | layers
    cand = [d for d in items if d["meta"].get("load") == "L2"]
    ranked = sorted(((score(d, tw, layers), d) for d in cand), key=lambda x: (-x[0], x[1]["rel"]))
    ranked = [(s, d) for s, d in ranked if s > 0]
    picked = ranked[:top]
    # Coverage guarantee: every selected layer contributes its best-scoring doc, so one verbose layer
    # cannot crowd another out of the shortlist.
    for l in sorted(layers):
        if not any(layer_of(d, {l}) for _, d in picked):
            best = next(((s, d) for s, d in ranked if layer_of(d, {l})), None)
            if best:
                picked.append(best)
    return sorted(picked, key=lambda x: (-x[0], x[1]["rel"]))


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--docs")
    ap.add_argument("--level", type=int, choices=[1, 2, 3], default=None)
    ap.add_argument("--task", default="")
    ap.add_argument("--layers", default="", help="comma list e.g. seo,design-system,backend-database")
    ap.add_argument("--top", type=int, default=8)
    ap.add_argument("--emit", action="store_true", help="print Level-2 document contents (within --budget)")
    ap.add_argument("--budget", type=int, default=6000, help="token budget for emitted Level-2 content")
    ap.add_argument("--max-lines", type=int, default=60)
    ap.add_argument("--changed", action="store_true")
    ap.add_argument("--mark-read", action="store_true")
    ap.add_argument("--stats", action="store_true")
    a = ap.parse_args()

    docs = pathlib.Path(a.docs) if a.docs else find_docs_root()
    items = collect(docs)
    cache_path = docs / "00-control-center" / ".wee-cache.json"

    if a.mark_read:
        cache = {d["rel"]: sha(d["text"]) for d in items}
        cache_path.write_text(__import__("json").dumps({"date": today(), "hashes": cache}, indent=1), encoding="utf-8")
        log(f"recorded {len(cache)} document hashes")
        return 0

    if a.changed:
        old = load_json(cache_path, {}).get("hashes", {})
        now = {d["rel"]: sha(d["text"]) for d in items}
        changed = [r for r in now if r in old and old[r] != now[r]]
        new = [r for r in now if r not in old]
        gone = [r for r in old if r not in now]
        print(f"# Changed since last --mark-read ({load_json(cache_path, {}).get('date', 'never')})")
        for title, lst in (("Modified", changed), ("New", new), ("Deleted", gone)):
            print(f"\n## {title} ({len(lst)})")
            print("\n".join(f"- {r}" for r in sorted(lst)) or "- none")
        if not old:
            print("\n(no cache yet — treat everything as unread; run --mark-read at the end of the session)")
        return 0

    if a.stats:
        by = {"L1": 0, "L2": 0, "L3": 0, "none": 0}
        for d in items:
            by[d["meta"].get("load", "none") if d["meta"].get("load") in by else "none"] += est_tokens(d["text"])
        pack = level1(items, a.max_lines)
        print("| Level | Docs tokens (est.) |\n|---|---|")
        for k, v in by.items():
            print(f"| {k} | {v} |")
        print(f"| **Level-1 pack (what is actually loaded)** | **{est_tokens(pack)}** |")
        print(f"| All docs | {sum(by.values())} |")
        return 0

    layers = {l.strip().replace("wee-", "") for l in a.layers.split(",") if l.strip()}
    level = a.level or (2 if a.task else 1)

    if level == 1:
        pack = level1(items, a.max_lines)
        print(pack)
        print(f"\n<!-- level-1 pack ≈ {est_tokens(pack)} tokens -->")
        return 0

    if level == 3:
        print("# Level-3 documents (open only when needed)")
        for d in items:
            if d["meta"].get("load") == "L3":
                print(f"- {d['rel']} — {d['meta'].get('purpose', '')}")
        return 0

    ranked = level2(items, a.task, layers, a.top)
    print(f"# Level-2 shortlist for: {a.task!r} (layers: {', '.join(sorted(layers)) or 'auto'})")
    if not ranked:
        print("- no tagged L2 document matched — fall back to MASTER_INDEX.md or run wee-codebase-intelligence")
    for s, d in ranked:
        print(f"- [{s:.1f}] {d['rel']} — {d['meta'].get('purpose', '')} (owner: {d['meta'].get('owner', '?')})")
    if a.emit:
        used = 0
        for s, d in ranked:
            t = est_tokens(d["body"])
            if used + t > a.budget:
                print(f"\n<!-- budget reached: skipped {d['rel']} (~{t} tokens) -->")
                continue
            used += t
            print(f"\n## {d['rel']}\n{d['body'].strip()}")
        print(f"\n<!-- emitted ≈ {used} tokens of {a.budget} budget -->")
    return 0


if __name__ == "__main__":
    sys.exit(main())

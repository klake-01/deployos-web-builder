#!/usr/bin/env python3
"""
docs_validate.py — validates the WEE docs control system.

Checks (E = error, W = warning):
  E  control-center files present (PROJECT_STATUS, ACTIVE_PLAN, CURRENT_BATCH, NEXT_ACTIONS, CHANGELOG, MASTER_INDEX)
  E  every document has frontmatter with owner (known skill or 'project'), purpose, load (L1/L2/L3)
  E  relative markdown links resolve
  E  unresolved template placeholders ({{...}})
  E  issue register rows have the required fields; contract registry rows have a valid status
  W  more than 6 L1 documents or Level-1 pack over --l1-budget tokens (token discipline)
  W  documents not verified for more than --stale-days
  W  empty documents (frontmatter only) and duplicate purposes (possible duplicated content)
  W  MASTER_INDEX.md out of date
Usage: python docs_validate.py [--docs DOCS] [--out REPORT.md] [--stale-days 120] [--l1-budget 2500]
Exit 0 = no errors.
"""
from __future__ import annotations

import argparse
import datetime as dt
import pathlib
import re
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _weelib import (LOAD_LEVELS, VALID_OWNERS, est_tokens, find_docs_root, iter_docs, parse_frontmatter,  # noqa: E402
                     read_table, today)

CONTROL = ["PROJECT_STATUS.md", "ACTIVE_PLAN.md", "CURRENT_BATCH.md", "NEXT_ACTIONS.md", "CHANGELOG.md", "MASTER_INDEX.md"]
ISSUE_FIELDS = ["ID", "Title", "Layers", "Severity", "Status"]
CONTRACT_STATUSES = {"ACTIVE", "DRAFT", "NEEDS_REVALIDATION", "VIOLATED", "RETIRED", "N/A"}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--docs")
    ap.add_argument("--out")
    ap.add_argument("--stale-days", type=int, default=120)
    ap.add_argument("--l1-budget", type=int, default=2500)
    a = ap.parse_args()
    docs = pathlib.Path(a.docs) if a.docs else find_docs_root()
    E, W, ok = [], [], 0

    for f in CONTROL:
        if not (docs / "00-control-center" / f).exists():
            E.append(f"missing 00-control-center/{f}")
    purposes: dict[str, str] = {}
    l1_tokens, l1_count = 0, 0
    for p in iter_docs(docs):
        rel = p.relative_to(docs).as_posix()
        text = p.read_text(encoding="utf-8", errors="ignore")
        meta, body = parse_frontmatter(text)
        if not meta:
            if rel.startswith("12-reports/"):
                continue          # raw tool output: never auto-loaded (no load level), referenced from batch evidence
            E.append(f"{rel}: no frontmatter")
            continue
        if meta.get("owner") not in VALID_OWNERS:
            E.append(f"{rel}: owner '{meta.get('owner')}' is not a known skill")
        if not meta.get("purpose"):
            E.append(f"{rel}: missing purpose")
        if meta.get("load") not in LOAD_LEVELS:
            E.append(f"{rel}: load must be L1/L2/L3")
        if meta.get("load") == "L1":
            l1_count += 1
            l1_tokens += est_tokens(body)
        if meta.get("load") == "L2" and not meta.get("tags"):
            W.append(f"{rel}: L2 doc without tags cannot be retrieved by task")
        if re.search(r"\{\{[A-Z_]+\}\}", text):
            E.append(f"{rel}: unresolved placeholder")
        if not body.strip():
            W.append(f"{rel}: empty document — delete it or add content (no empty docs)")
        lv = meta.get("last_verified", "")
        try:
            if (dt.date.today() - dt.date.fromisoformat(lv)).days > a.stale_days:
                W.append(f"{rel}: last_verified {lv} older than {a.stale_days} days")
        except ValueError:
            W.append(f"{rel}: last_verified missing/invalid")
        pur = meta.get("purpose", "").lower()
        if pur and pur in purposes and meta.get("load") != "L3":
            W.append(f"{rel}: same purpose as {purposes[pur]} — possible duplicated content")
        purposes.setdefault(pur, rel)
        for link in re.findall(r"\]\(([^)#\s]+\.md)(?:#[^)]*)?\)", body):
            if link.startswith("http"):
                continue
            if not (p.parent / link).resolve().exists():
                E.append(f"{rel}: broken link -> {link}")
        ok += 1

    reg = docs / "09-issues" / "ISSUE_REGISTER.md"
    if reg.exists():
        hdr, rows, _ = read_table(reg.read_text(encoding="utf-8"), "ID")
        miss = [f for f in ISSUE_FIELDS if f not in hdr]
        if miss:
            E.append(f"ISSUE_REGISTER: missing columns {miss}")
        for r in rows:
            if not re.fullmatch(r"ISS-\d{3,}", r.get("ID", "")):
                E.append(f"ISSUE_REGISTER: bad id '{r.get('ID')}'")
    creg = docs / "08-cross-layer-validation" / "CONTRACT_REGISTRY.md"
    if creg.exists():
        _, rows, _ = read_table(creg.read_text(encoding="utf-8"), "Contract ID")
        for r in rows:
            if r.get("Status", "").upper() not in CONTRACT_STATUSES:
                E.append(f"CONTRACT_REGISTRY: {r.get('Contract ID')} invalid status '{r.get('Status')}'")
            rel = r.get("Related documents", "").strip().split(",")[0].strip()
            if rel and not (docs / rel).exists():
                msg = f"CONTRACT_REGISTRY: {r.get('Contract ID')} related doc '{rel}' does not exist — point it to the doc that holds the contract"
                # A DRAFT contract may name a doc its owner skill has not written yet; an enforced one may not.
                if r.get("Status", "").upper() not in ("DRAFT", "RETIRED", "N/A"):
                    E.append(msg)
    if l1_count > 6:
        W.append(f"{l1_count} L1 documents (max 6 recommended) — demote some to L2")
    if l1_tokens > a.l1_budget:
        W.append(f"Level-1 bodies ≈ {l1_tokens} tokens > budget {a.l1_budget} — summarise control-center docs")
    idx = pathlib.Path(__file__).with_name("docs_index.py")
    if idx.exists() and subprocess.run([sys.executable, str(idx), "--docs", str(docs), "--check"],
                                       capture_output=True).returncode != 0:
        W.append("MASTER_INDEX.md out of date — run docs_index.py")

    lines = [f"# Docs validation — {today()}", "",
             f"Result: **{'FAIL' if E else 'PASS'}** — {len(E)} errors, {len(W)} warnings, {ok} documents checked · Level-1 ≈ {l1_tokens} tokens in {l1_count} docs",
             "", "## Errors", *([f"- {e}" for e in E] or ["- none"]), "", "## Warnings", *([f"- {w}" for w in W] or ["- none"])]
    report = "\n".join(lines) + "\n"
    print(report)
    if a.out:
        pathlib.Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        pathlib.Path(a.out).write_text(report, encoding="utf-8")
    return 1 if E else 0


if __name__ == "__main__":
    sys.exit(main())

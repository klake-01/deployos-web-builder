#!/usr/bin/env python3
"""
batch.py — implementation-batch lifecycle with enforced gates.

Batch files live in docs/06-planning/BATCHES/<PLAN-ID>/<BATCH-ID>.md (frontmatter = source of truth).
States: PLANNED → READY → IN_PROGRESS → VALIDATING → DONE   (or BLOCKED / FAILED)

Commands
  new      --plan PLAN-003 --title "Foundation" [--layers seo,design-system] [--deps B-003-01] [--files a,b]
  list     [--plan PLAN-003]
  start    B-003-02            refuses unless every dependency is DONE; writes CURRENT_BATCH.md + NEXT_ACTIONS.md
  validate B-003-02            IN_PROGRESS → VALIDATING
  done     B-003-02 --evidence "build ok; seo check 0 errors" [--accept-not-run "reason"]
           refuses unless all acceptance criteria are ticked [x] and no test line says NOT RUN
           (unless --accept-not-run documents why); then points CURRENT_BATCH to the next ready batch
  block|fail B-003-02 --reason "..."
Every transition appends to CHANGELOG.md and refreshes the batch table in ACTIVE_PLAN.md.
"""
from __future__ import annotations

import argparse
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _weelib import die, find_docs_root, log, parse_frontmatter, read_table, today, write_table  # noqa: E402

TEMPLATE = """---
owner: wee-plan
purpose: Batch {bid} — {title}
load: L2
tags: [batch, {plan_tag}, {layers_tags}]
last_verified: {date}
batch_id: {bid}
plan: {plan}
status: PLANNED
depends_on: [{deps}]
layers: [{layers}]
---
# {bid} — {title}

## Objective
_TODO: one sentence — what is true when this batch is done._

## Files / modules affected
{files}

## Dependencies
{deps_text}

## Implementation instructions
1. _TODO_

## Acceptance criteria
- [ ] _TODO: testable criterion_

## Tests (record real results; write NOT RUN + reason if not executed)
| Type | Command / spec | Result |
|---|---|---|
| unit | _TODO_ | NOT RUN |
| integration | n/a | — |
| e2e | _TODO_ | NOT RUN |

## Cross-layer validation
- Contracts to revalidate: _TODO (e.g. CT-ARCH-SEO)_

## Documentation updates
- _TODO_

## Evidence log
"""
ORDER = ["PLANNED", "READY", "IN_PROGRESS", "VALIDATING", "DONE"]


def bdir(docs, plan=None):
    base = docs / "06-planning" / "BATCHES"
    return base / plan if plan else base


def all_batches(docs):
    out = []
    for p in sorted(bdir(docs).rglob("B-*.md")):
        meta, body = parse_frontmatter(p.read_text(encoding="utf-8"))
        out.append({"path": p, "meta": meta, "body": body})
    return out


def find(docs, bid):
    for b in all_batches(docs):
        if b["meta"].get("batch_id") == bid:
            return b
    die(f"batch {bid} not found")


def set_status(b, status, note=""):
    text = b["path"].read_text(encoding="utf-8")
    text = re.sub(r"^status: .*$", f"status: {status}", text, count=1, flags=re.M)
    text = re.sub(r"^last_verified: .*$", f"last_verified: {today()}", text, count=1, flags=re.M)
    if note:
        text = text.rstrip() + f"\n- {today()} {status}: {note}\n"
    b["path"].write_text(text, encoding="utf-8")
    b["meta"]["status"] = status


def changelog(docs, typ, ref, note):
    p = docs / "00-control-center" / "CHANGELOG.md"
    if p.exists():
        with p.open("a", encoding="utf-8") as f:
            f.write(f"| {today()} | {typ} | {ref} | {note.replace('|', '/')} |\n")


def refresh_active_plan(docs, plan):
    p = docs / "00-control-center" / "ACTIVE_PLAN.md"
    if not p.exists():
        return
    rows = [{"Batch": b["meta"]["batch_id"], "Title": b["meta"].get("purpose", "").split("—", 1)[-1].strip(),
             "Status": b["meta"].get("status"), "Depends on": ", ".join(b["meta"].get("depends_on", [])) or "—"}
            for b in all_batches(docs) if b["meta"].get("plan") == plan]
    p.write_text(write_table(p.read_text(encoding="utf-8"), "Batch", ["Batch", "Title", "Status", "Depends on"], rows),
                 encoding="utf-8")


def deps_done(docs, b):
    status = {x["meta"]["batch_id"]: x["meta"].get("status") for x in all_batches(docs)}
    return [d for d in b["meta"].get("depends_on", []) if status.get(d) != "DONE"]


def write_current(docs, b):
    cc = docs / "00-control-center"
    if b is None:
        body = "No batch in progress. The active plan is complete or waiting for approval — see ACTIVE_PLAN.md."
        nxt = "- Run `/wee-plan` for the next request, or review ACTIVE_PLAN.md."
    else:
        crit = re.search(r"## Acceptance criteria\n(.*?)\n## ", b["body"], re.S)
        rel = b["path"].relative_to(docs).as_posix()
        body = (f"**{b['meta']['batch_id']}** — {b['meta'].get('purpose', '')}\n\n"
                f"Status: **{b['meta'].get('status')}** · Plan: {b['meta'].get('plan')} · Layers: {', '.join(b['meta'].get('layers', []))}\n\n"
                f"Batch file: [{rel}](../{rel})\n\nAcceptance criteria:\n{crit.group(1).strip() if crit else '- see batch file'}")
        nxt = (f"1. Run `/wee-execute` to continue **{b['meta']['batch_id']}** (open the batch file first).\n"
               f"2. When its acceptance criteria and tests pass: `python docs/11-scripts/batch.py done {b['meta']['batch_id']} --evidence \"…\"`.")
    head = lambda name, purpose: f"---\nowner: wee-execute\npurpose: {purpose}\nload: L1\ntags: [status, batch]\nlast_verified: {today()}\n---\n# {name}\n\n"
    (cc / "CURRENT_BATCH.md").write_text(head("Current Batch", "The exact batch being implemented now") + body + "\n", encoding="utf-8")
    (cc / "NEXT_ACTIONS.md").write_text(head("Next Actions", "How to resume work in a new conversation") + nxt + "\n", encoding="utf-8")


def next_ready(docs, plan):
    for b in all_batches(docs):
        if b["meta"].get("plan") == plan and b["meta"].get("status") in ("PLANNED", "READY") and not deps_done(docs, b):
            return b
    return None


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["new", "list", "start", "validate", "done", "block", "fail"])
    ap.add_argument("bid", nargs="?")
    ap.add_argument("--docs")
    ap.add_argument("--plan")
    ap.add_argument("--title", default="")
    ap.add_argument("--layers", default="")
    ap.add_argument("--deps", default="")
    ap.add_argument("--files", default="")
    ap.add_argument("--evidence", default="")
    ap.add_argument("--accept-not-run", default="")
    ap.add_argument("--reason", default="")
    a = ap.parse_args()
    docs = pathlib.Path(a.docs) if a.docs else find_docs_root()

    if a.cmd == "new":
        if not a.plan or not a.title:
            die("--plan and --title required")
        num = re.sub(r"\D", "", a.plan) or "000"
        existing = [b for b in all_batches(docs) if b["meta"].get("plan") == a.plan]
        bid = f"B-{num}-{len(existing) + 1:02d}"
        layers = [l.strip() for l in a.layers.split(",") if l.strip()]
        deps = [d.strip() for d in a.deps.split(",") if d.strip()]
        files = "\n".join(f"- `{f.strip()}`" for f in a.files.split(",") if f.strip()) or "- _TODO_"
        text = TEMPLATE.format(bid=bid, title=a.title, plan=a.plan, plan_tag=a.plan.lower(), date=today(),
                               layers=", ".join(layers), layers_tags=", ".join(layers) or "general",
                               deps=", ".join(deps), files=files,
                               deps_text="\n".join(f"- {d} must be DONE" for d in deps) or "- none")
        p = bdir(docs, a.plan) / f"{bid}.md"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding="utf-8")
        refresh_active_plan(docs, a.plan)
        print(p)
        return 0

    if a.cmd == "list":
        print("| Batch | Status | Depends on | Purpose |\n|---|---|---|---|")
        for b in all_batches(docs):
            if a.plan and b["meta"].get("plan") != a.plan:
                continue
            print(f"| {b['meta']['batch_id']} | {b['meta'].get('status')} | {', '.join(b['meta'].get('depends_on', [])) or '—'} | {b['meta'].get('purpose', '')} |")
        return 0

    if not a.bid:
        die("batch id required")
    b = find(docs, a.bid)
    plan = b["meta"].get("plan")

    if a.cmd == "start":
        open_deps = deps_done(docs, b)
        if open_deps:
            die(f"cannot start {a.bid}: dependencies not DONE: {open_deps}")
        if b["meta"].get("status") in ("DONE",):
            die(f"{a.bid} is already DONE")
        set_status(b, "IN_PROGRESS", a.evidence or "started")
        write_current(docs, b)
        changelog(docs, "IMPLEMENTED", a.bid, "batch started")
    elif a.cmd == "validate":
        if b["meta"].get("status") != "IN_PROGRESS":
            die(f"{a.bid} must be IN_PROGRESS (is {b['meta'].get('status')})")
        set_status(b, "VALIDATING", a.evidence or "implementation complete, validating")
        write_current(docs, b)
    elif a.cmd == "done":
        if b["meta"].get("status") not in ("IN_PROGRESS", "VALIDATING"):
            die(f"{a.bid} must be IN_PROGRESS or VALIDATING to close (is {b['meta'].get('status')})")
        body = b["path"].read_text(encoding="utf-8")
        crit = re.search(r"## Acceptance criteria\n(.*?)\n## ", body, re.S)
        unticked = re.findall(r"- \[ \] (.+)", crit.group(1)) if crit else ["(no acceptance criteria section)"]
        if unticked:
            die(f"cannot close {a.bid}: unticked acceptance criteria: {unticked}")
        tests = re.search(r"## Tests.*?\n(.*?)\n## ", body, re.S)
        not_run = re.findall(r"^\|\s*([^|]+?)\s*\|[^|\n]*\|\s*NOT RUN\b[^|\n]*\|", tests.group(1), re.M) if tests else []
        if not_run and not a.accept_not_run:
            die(f"cannot close {a.bid}: tests NOT RUN {not_run} — run them, or pass --accept-not-run \"reason\" (recorded)")
        if not a.evidence:
            die("--evidence is required (what was actually executed and observed)")
        note = a.evidence + (f" | NOT RUN accepted: {a.accept_not_run}" if not_run else "")
        set_status(b, "DONE", note)
        changelog(docs, "VALIDATED", a.bid, note)
        write_current(docs, next_ready(docs, plan))
    elif a.cmd in ("block", "fail"):
        if not a.reason:
            die("--reason required")
        set_status(b, "BLOCKED" if a.cmd == "block" else "FAILED", a.reason)
        changelog(docs, "ISSUE", a.bid, f"{a.cmd}: {a.reason}")
        write_current(docs, b)
    refresh_active_plan(docs, plan)
    log(f"{a.bid} → {b['meta'].get('status')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

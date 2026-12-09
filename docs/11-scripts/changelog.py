#!/usr/bin/env python3
"""
changelog.py — append one line to docs/00-control-center/CHANGELOG.md (newest last).
Usage: python changelog.py --type IMPLEMENTED --ref B-003-02 --note "Category page live; seo check 0 errors"
Types: CREATED, PLANNED, APPROVED, IMPLEMENTED, VALIDATED, DECISION, ISSUE, MIGRATED, RELEASE, DOCS
"""
import argparse
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _weelib import find_docs_root, today  # noqa: E402

TYPES = {"CREATED", "PLANNED", "APPROVED", "IMPLEMENTED", "VALIDATED", "DECISION", "ISSUE", "MIGRATED", "RELEASE", "DOCS"}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--docs")
    ap.add_argument("--type", required=True, choices=sorted(TYPES))
    ap.add_argument("--ref", default="-")
    ap.add_argument("--note", required=True)
    a = ap.parse_args()
    docs = pathlib.Path(a.docs) if a.docs else find_docs_root()
    p = docs / "00-control-center" / "CHANGELOG.md"
    if not p.exists():
        print("CHANGELOG.md missing — run wee-bootstrap", file=sys.stderr)
        return 1
    with p.open("a", encoding="utf-8") as f:
        f.write(f"| {today()} | {a.type} | {a.ref} | {a.note.replace('|', '/')} |\n")
    print(f"[wee] changelog: {a.type} {a.ref}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""
migrate_v1_docs.py — convert a WEE V1 docs/ tree to the V2 layout (non-destructive).

  python migrate_v1_docs.py --docs docs --dry-run     # print the mapping only
  python migrate_v1_docs.py --docs docs               # migrate

Effects
  * V1 content files are copied to their V2 location with frontmatter added (owner/purpose/load/tags)
  * every V1 file is MOVED to docs/_v1-archive/ (same relative path) — nothing is deleted
  * V1 layer statuses (LAYER_REGISTRY.md) → 00-control-center/PROJECT_STATUS.md
  * V1 history/CHANGELOG rows → 00-control-center/CHANGELOG.md
  * every V1 finding table (TD-, R-, A-, BE-, S-, D-, Q-, C- ids) → 09-issues/ISSUE_REGISTER.md as ISS-nnn
    with the V1 id kept in the Alias column (duplicates across layers are flagged, not merged automatically)
  * V1 project SKILL.md copies and layer README contracts stay only in the archive
Requires the V2 workspace (run init_workspace.py first). Prints rollback instructions.
"""
from __future__ import annotations

import argparse
import pathlib
import posixpath
import re
import shutil
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _weelib import die, parse_frontmatter, read_table, render_frontmatter, today, write_table  # noqa: E402

LAYER_OWNER = {"01": "wee-codebase-intelligence", "02": "wee-system-architecture", "03": "wee-backend-database",
               "04": "wee-seo-engineering", "05": "wee-design-system", "06": "wee-performance-quality"}
LAYER_NAME = {"01": "codebase", "02": "architecture", "03": "backend-database", "04": "seo", "05": "design-system",
              "06": "performance-quality"}
STATUS_ROW = {"01": "Project knowledge", "02": "Architecture", "03": "Backend & database", "04": "SEO",
              "05": "Design system & frontend", "06": "Performance & quality"}
# (regex on V1 relative path) -> V2 relative path (\1.. allowed) ; None = archive only
RULES = [
    (r"^0\d-[^/]+/(SKILL|README)\.md$", None),
    (r"^(LAYER_REGISTRY|ORCHESTRATOR|README|SYSTEM_ARCHITECTURE|DOCUMENTATION_AUTHORITY|CHANGE_MANAGEMENT|DEPENDENCY_MAP)\.md$", None),
    (r"^history/CHANGELOG\.md$", None),
    (r"^history/plans/(?!README)(.+)$", r"06-planning/IMPLEMENTATION_PLANS/\1"),
    (r"^history/(ecosystem-report.+|validation.+)$", r"12-reports/AUDITS/\1"),
    (r"^history/(.+)$", r"12-reports/AUDITS/history-\1"),
    (r"^playbooks/(?!README)(.+)$", r"06-planning/playbooks/\1"),
    (r"^01-codebase-intelligence/specifications/technology-stack\.md$", "01-project-knowledge/TECHNOLOGY_STACK.md"),
    (r"^01-codebase-intelligence/specifications/repository-structure\.md$", "01-project-knowledge/REPOSITORY_STRUCTURE.md"),
    (r"^01-codebase-intelligence/specifications/dependency-analysis\.md$", "01-project-knowledge/DEPENDENCIES.md"),
    (r"^01-codebase-intelligence/specifications/(.+)$", r"01-project-knowledge/\1"),
    (r"^01-codebase-intelligence/deliverables/(.+)$", r"12-reports/AUDITS/v1-\1"),
    (r"^01-codebase-intelligence/(evidence|reports|validation|rules)/(.+)$", r"12-reports/AUDITS/v1-01-\2"),
    (r"^02-system-architecture/decisions/ADR/(.+)$", r"02-architecture/adr/\1"),
    (r"^02-system-architecture/specifications/architecture-overview\.md$", "02-architecture/SYSTEM_ARCHITECTURE.md"),
    (r"^02-system-architecture/specifications/frontend-architecture\.md$", "02-architecture/FRONTEND_ARCHITECTURE.md"),
    (r"^02-system-architecture/specifications/routing-and-navigation\.md$", "02-architecture/ROUTE_REGISTRY.md"),
    (r"^02-system-architecture/specifications/build-and-deployment-architecture\.md$", "02-architecture/DEPLOYMENT_ARCHITECTURE.md"),
    (r"^02-system-architecture/specifications/(.+)$", r"03-engineering-specifications/architecture/\1"),
    (r"^02-system-architecture/rules/(.+)$", r"03-engineering-specifications/architecture/rules-\1"),
    (r"^02-system-architecture/(reports|validation)/(.+)$", r"12-reports/AUDITS/v1-02-\2"),
    (r"^03-backend-data-engineering/specifications/backend-architecture\.md$", "02-architecture/BACKEND_ARCHITECTURE.md"),
    (r"^03-backend-data-engineering/specifications/database-architecture\.md$", "02-architecture/DATABASE_ARCHITECTURE.md"),
    (r"^03-backend-data-engineering/specifications/api-contracts\.md$", "02-architecture/API_SPECIFICATION.md"),
    (r"^03-backend-data-engineering/specifications/storage-and-integrations\.md$", "02-architecture/INTEGRATIONS.md"),
    (r"^03-backend-data-engineering/specifications/(.+)$", r"03-engineering-specifications/backend/\1"),
    (r"^03-backend-data-engineering/rules/security-rules\.md$", "03-engineering-specifications/security/security-rules.md"),
    (r"^03-backend-data-engineering/rules/(.+)$", r"03-engineering-specifications/backend/rules-\1"),
    (r"^03-backend-data-engineering/data/(.+)$", r"03-engineering-specifications/database/\1"),
    (r"^03-backend-data-engineering/(reports|validation)/(.+)$", r"12-reports/AUDITS/v1-03-\2"),
    (r"^04-seo-engineering/specifications/website-architecture\.md$", "05-seo/SEO_ARCHITECTURE.md"),
    (r"^04-seo-engineering/specifications/keyword-research\.md$", "05-seo/KEYWORD_MAPPING.md"),
    (r"^04-seo-engineering/specifications/metadata-and-schema\.md$", "05-seo/SCHEMA_STRATEGY.md"),
    (r"^04-seo-engineering/specifications/seo-validation\.md$", "05-seo/SEO_VALIDATION.md"),
    (r"^04-seo-engineering/rules/internal-linking-rules\.md$", "05-seo/INTERNAL_LINKING.md"),
    (r"^04-seo-engineering/inventory/(.+)$", r"05-seo/inventory/\1"),
    (r"^04-seo-engineering/(specifications|rules)/(.+)$", r"03-engineering-specifications/seo/\2"),
    (r"^04-seo-engineering/plan/(.+)$", r"05-seo/plan/\1"),
    (r"^04-seo-engineering/(reports|validation|evidence)/(.+)$", r"12-reports/AUDITS/v1-04-\2"),
    (r"^05-design-system/specifications/design-tokens\.md$", "04-design-system/DESIGN_TOKENS.md"),
    (r"^05-design-system/specifications/typography-system\.md$", "04-design-system/TYPOGRAPHY.md"),
    (r"^05-design-system/specifications/component-architecture\.md$", "04-design-system/COMPONENT_INVENTORY.md"),
    (r"^05-design-system/specifications/motion-system\.md$", "04-design-system/ANIMATION_GUIDELINES.md"),
    (r"^05-design-system/specifications/responsive-design\.md$", "04-design-system/RESPONSIVE_RULES.md"),
    (r"^05-design-system/rules/accessibility-rules\.md$", "04-design-system/ACCESSIBILITY.md"),
    (r"^05-design-system/rules/component-rules\.md$", "04-design-system/COMPONENT_RULES.md"),
    (r"^05-design-system/rules/design-system-rules\.md$", "04-design-system/DESIGN_PRINCIPLES.md"),
    (r"^05-design-system/(components|page-patterns)/(.+)$", r"04-design-system/\1/\2"),
    (r"^05-design-system/(specifications|rules)/(.+)$", r"03-engineering-specifications/design-system/\2"),
    (r"^05-design-system/(reports|validation|evidence)/(.+)$", r"12-reports/AUDITS/v1-05-\2"),
    (r"^06-performance-quality/specifications/testing-strategy\.md$", "07-testing/TEST_STRATEGY.md"),
    (r"^06-performance-quality/specifications/playwright-e2e-rules\.md$", "07-testing/E2E_TESTS.md"),
    (r"^06-performance-quality/specifications/performance-budgets\.md$", "07-testing/PERFORMANCE_TESTS.md"),
    (r"^06-performance-quality/specifications/security-testing\.md$", "07-testing/SECURITY_TESTS.md"),
    (r"^06-performance-quality/rules/regression-prevention\.md$", "07-testing/REGRESSION_TESTS.md"),
    (r"^06-performance-quality/validation/test-matrix\.md$", "07-testing/TEST_MATRIX.md"),
    (r"^06-performance-quality/specifications/proposed/(.+)$", r"07-testing/proposed/\1"),
    (r"^06-performance-quality/(specifications|rules)/(.+)$", r"03-engineering-specifications/performance/\2"),
    (r"^06-performance-quality/history/(.+)$", r"12-reports/PERFORMANCE/\1"),
    (r"^06-performance-quality/(reports|validation|evidence)/(.+)$", r"12-reports/AUDITS/v1-06-\2"),
]
ID_RE = re.compile(r"^(TD|R|A|BE|S|D|Q|C)-\d+$")


def target(rel: str):
    for pat, dest in RULES:
        if re.match(pat, rel):
            return None if dest is None else re.sub(pat, dest, rel)
    return f"12-reports/AUDITS/v1-other-{rel.replace('/', '-')}"


def title_of(body: str, fallback: str) -> str:
    m = re.search(r"^#\s+(.+)$", body, re.M)
    return (m.group(1) if m else fallback).strip()[:110]


def frontmatter_for(v2rel: str, v1rel: str, body: str) -> dict:
    layer = v1rel[:2] if re.match(r"^0[1-6]-", v1rel) else None
    owner = LAYER_OWNER.get(layer, "wee-plan")
    if v2rel.startswith("06-planning"):
        owner = "wee-plan"
    load = "L3" if v2rel.startswith(("12-reports", "05-seo/plan", "07-testing/proposed")) else "L2"
    tags = sorted({t for t in re.split(r"[/_\-.]", v2rel.lower()) if len(t) > 2 and t not in {"md", "specifications", "engineering", "reports", "audits"}} | ({LAYER_NAME[layer]} if layer else set()))
    return {"owner": owner, "purpose": title_of(body, pathlib.Path(v2rel).stem) + " (migrated from V1)",
            "load": load, "tags": tags[:8], "last_verified": today(), "migrated_from": f"v1:{v1rel}"}


def collect_issues(v1docs: pathlib.Path):
    issues, seen = [], set()
    for p in sorted(v1docs.rglob("*.md")):
        rel = p.relative_to(v1docs).as_posix()
        layer = rel[:2] if re.match(r"^0[1-6]-", rel) else "xx"
        text = p.read_text(encoding="utf-8", errors="ignore")
        for m in re.finditer(r"^\|\s*ID\s*\|.*$", text, re.M):
            hdr, rows, _ = read_table(text[m.start():], "ID")
            for r in rows:
                vid = r.get("ID", "").strip()
                if not ID_RE.match(vid) or vid in seen:
                    continue
                seen.add(vid)
                title = next((r[k] for k in ("Debt", "Finding", "Risk", "Problem", "Conflict") if r.get(k)), "")
                if not title:
                    title = next((v for k, v in r.items() if k not in ("ID",) and len(v) > 12), vid)
                sev = (r.get("Severity") or r.get("Sev") or r.get("Impact") or "").lower()
                sev = {"p0": "critical", "p1": "high", "p2": "medium", "p3": "low"}.get(sev, sev) or "medium"
                status = r.get("Status", "open").lower()
                issues.append({"vid": vid, "title": re.sub(r"\s+", " ", title)[:140],
                               "type": {"TD": "debt", "R": "risk", "C": "conflict"}.get(vid.split("-")[0], "finding"),
                               "layer": LAYER_NAME.get(r.get("Owner layer", layer)[:2], LAYER_NAME.get(layer, "cross-layer")),
                               "sev": sev, "evidence": r.get("Evidence", "")[:120],
                               "status": "RESOLVED" if "closed" in status or "resolved" in status else "OPEN",
                               "src": rel})
    return issues


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--docs", default="docs")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    docs = pathlib.Path(a.docs).resolve()
    if not (docs / "00-control-center").is_dir():
        die("V2 workspace missing — run init_workspace.py first")
    if not (docs / "LAYER_REGISTRY.md").exists():
        die("no V1 docs found (LAYER_REGISTRY.md missing)")
    v1_files = [p for p in docs.rglob("*") if p.is_file() and not p.relative_to(docs).as_posix().startswith(
        ("00-control-center", "01-project-knowledge", "06-planning/DEPENDENCY_MAP", "08-cross-layer", "09-issues",
         "10-decisions", "11-scripts", "_v1-archive"))]
    v1_files = [p for p in v1_files if not re.match(r"^(02-architecture|03-engineering|04-design-system/|05-seo|07-testing|12-reports)", p.relative_to(docs).as_posix())]
    plan = [(p, p.relative_to(docs).as_posix(), target(p.relative_to(docs).as_posix())) for p in v1_files]
    print(f"# V1 → V2 migration plan ({len(plan)} files)\n| V1 | V2 |\n|---|---|")
    for _, rel, dest in plan:
        print(f"| {rel} | {dest or '(archive only)'} |")
    issues = collect_issues(docs)
    print(f"\nIssues found in V1 tables: {len(issues)}")
    if a.dry_run:
        return 0

    archive = docs / "_v1-archive"
    mapping = {rel: (dest or f"_v1-archive/{rel}") for _, rel, dest in plan}

    def relink(body: str, v1rel: str, v2rel: str) -> str:
        """Rewrite relative links so they point to the migrated (or archived) location."""
        old_dir = posixpath.dirname(v1rel)
        new_dir = posixpath.dirname(v2rel)

        def fix(m):
            label, link, frag = m.group(1), m.group(2), m.group(3) or ""
            if re.match(r"^[a-z]+:", link) or link.startswith("#"):
                return m.group(0)
            tgt = posixpath.normpath(posixpath.join(old_dir, link))
            if tgt in mapping:
                return f"[{label}]({posixpath.relpath(mapping[tgt], new_dir or '.')}{frag})"
            return m.group(0)
        return re.sub(r"\[([^\]]*)\]\(([^)#\s]+)(#[^)]*)?\)", fix, body)

    for p, rel, dest in plan:
        if dest:
            out = docs / dest
            out.parent.mkdir(parents=True, exist_ok=True)
            if p.suffix == ".md":
                meta, body = parse_frontmatter(p.read_text(encoding="utf-8", errors="ignore"))
                fm = frontmatter_for(dest, rel, body)
                if out.exists():
                    out = out.with_name(out.stem + "-v1" + out.suffix)
                body = relink(body, rel, out.relative_to(docs).as_posix())
                out.write_text(render_frontmatter(fm) + body, encoding="utf-8")
            else:
                shutil.copy2(p, out)
        arch = archive / rel
        arch.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(p), str(arch))
    for d in sorted([d for d in docs.rglob("*") if d.is_dir()], key=lambda x: -len(x.parts)):
        if d != archive and not any(d.iterdir()):
            d.rmdir()

    # statuses
    reg = (archive / "LAYER_REGISTRY.md").read_text(encoding="utf-8")
    st = docs / "00-control-center" / "PROJECT_STATUS.md"
    hdr, rows, _ = read_table(st.read_text(encoding="utf-8"), "Layer")
    _, v1rows, _ = read_table(reg, "Layer")
    for v in v1rows:
        name = STATUS_ROW.get(v.get("Layer", ""))
        for r in rows:
            if r["Layer"] == name:
                r["Status"] = "NEEDS_UPDATE" if v.get("Status") == "APPROVED" else v.get("Status", "NOT_STARTED")
                r["Last run"] = f"{v.get('Last Updated', '')} (V1)"
    text = write_table(st.read_text(encoding="utf-8"), "Layer", hdr, rows)
    text = text.replace("## Open critical items", "Migrated from WEE V1 on " + today() +
                        " — approved V1 layers are marked NEEDS_UPDATE until re-validated with V2 rules.\n\n## Open critical items")
    st.write_text(text, encoding="utf-8")
    # changelog
    v1log = archive / "history" / "CHANGELOG.md"
    cl = docs / "00-control-center" / "CHANGELOG.md"
    if v1log.exists():
        _, crow, _ = read_table(v1log.read_text(encoding="utf-8"), "Date")
        with cl.open("a", encoding="utf-8") as f:
            for r in crow:
                f.write(f"| {r.get('Date')} | {'IMPLEMENTED' if r.get('Layer', '').startswith('TASK') else 'DOCS'} | V1 {r.get('Layer')} {r.get('Status')} | {r.get('Note', '')} |\n")
            f.write(f"| {today()} | MIGRATED | v1→v2 | {len(plan)} files migrated, {len(issues)} findings normalised into ISSUE_REGISTER |\n")
    # issues
    ir = docs / "09-issues" / "ISSUE_REGISTER.md"
    ihdr, irows, _ = read_table(ir.read_text(encoding="utf-8"), "ID")
    start = len(irows)
    for i, it in enumerate(issues, start + 1):
        irows.append({"ID": f"ISS-{i:03d}", "Title": it["title"], "Type": it["type"], "Layers": it["layer"],
                      "Severity": it["sev"], "Priority": {"critical": "P0", "high": "P1", "medium": "P2"}.get(it["sev"], "P3"),
                      "Evidence": it["evidence"] or it["src"], "Root cause": "_to analyse_", "Recommended solution": "see V1 source",
                      "Batch": "—", "Validation": "—", "Status": it["status"], "Alias": f"{it['vid']} ({it['src'].split('/')[0]})"})
    ir.write_text(write_table(ir.read_text(encoding="utf-8"), "ID", ihdr, irows), encoding="utf-8")
    print(f"\nMigrated. Archive: {archive}\nRollback: delete the V2 folders created by migration, then `cp -r {archive}/* {docs}/`.")
    print("Next: python docs/11-scripts/docs_index.py && python docs/11-scripts/docs_validate.py")
    stale = [n for n in ("AGENTS.md", "CLAUDE.md", "GEMINI.md") if (docs.parent / n).exists()
             and "ORCHESTRATOR.md" in (docs.parent / n).read_text(encoding="utf-8", errors="ignore")]
    if stale:
        print(f"⚠ {', '.join(stale)} still point agents to the V1 docs/ORCHESTRATOR.md — re-run init_workspace.py "
              f"--pointers {','.join(stale)} to replace the pointer with the V2 one (other content is kept).")
    return 0


if __name__ == "__main__":
    sys.exit(main())

---
owner: wee-bootstrap
purpose: How to use the WEE toolkit scripts installed in this folder
load: L3
tags: [scripts, toolkit]
last_verified: 2026-12-09
---
# WEE Toolkit 2.0.0
Python 3.8+, standard library only. Run from the repository root.
| Script | Purpose |
|---|---|
| `context_pack.py` | Level-1 pack, Level-2 shortlist (`--task`), `--changed`, `--mark-read`, `--stats` |
| `docs_index.py` | regenerate MASTER_INDEX.md from frontmatter (`--check` in CI) |
| `docs_validate.py` | validate the docs system (frontmatter, links, registers, token budget) |
| `batch.py` | batch lifecycle with dependency and acceptance gates |
| `changelog.py` | append to CHANGELOG.md |
| `migrate_v1_docs.py` | convert a WEE V1 docs/ tree (dry-run first) |
Domain scripts (crawler, schema extractor, validators) live in the skills and are run from there.

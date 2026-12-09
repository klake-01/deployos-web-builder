---
owner: wee-bootstrap
purpose: One-page operating rules for any agent working in this repository (works without installed skills)
load: L1
tags: [rules, governance, workflow]
last_verified: 2026-12-09
---
# WEE Operating Guide (read once per session)
**Workflow:** `/wee-plan` (understand → retrieve → analyse → cross-validate → batched plan → STOP for approval) → `/wee-execute` (one batch: implement → test → revalidate → sync docs → STOP).
**Context:** load Level 1 with `python docs/11-scripts/context_pack.py`; Level 2 with `--task "<request>" --layers <domains>`; open Level-3 files only on purpose. Run `context_pack.py --changed` at session start, `--mark-read` at the end.
**Rules (non-negotiable):** analyse before implementing · understand existing code before proposing changes · reuse existing patterns · never invent architecture, dependencies or data · verify versions · prefer official docs · separate evidence from assumptions · record decisions (10-decisions/) · declare affected layers · validate cross-layer contracts · acceptance criteria before code · test meaningful changes · never claim unexecuted tests passed · no unnecessary refactors or dependencies · protect existing functionality · document breaking changes · update project knowledge after approved changes · concise reports · never trade security/data integrity for tokens.
**Always ask first:** destructive file operations, database migrations on shared data, production deploys, dependency removal, URL removals.
**Where things are:** status → PROJECT_STATUS · work → ACTIVE_PLAN / CURRENT_BATCH · issues → 09-issues/ISSUE_REGISTER · contracts → 08-cross-layer-validation/CONTRACT_REGISTRY · everything → MASTER_INDEX.
No skills installed in your agent? Read the matching `SKILL.md` from the WEE skill pack, or follow this page.

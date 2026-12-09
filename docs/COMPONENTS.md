---
owner: project
purpose: UI primitives, shared chrome, page modules, and admin component catalog
load: L3
tags: [reference, project-docs]
last_verified: 2026-12-09
---
# Components Catalog

This catalog documents every React component in `src/components/`, organized by domain layer, with responsibilities and key props.

## 1. UI Primitives (`src/components/ui/`)

Thin, accessible wrappers built on Radix UI, Tailwind CSS v4, and `class-variance-authority`:

| Component File | Underlying Primitive | Role & Key Variants |
| --- | --- | --- |
| `button.tsx` | `@radix-ui/react-slot` | Variants: `brand` (`.cta-primary`), `secondaryOrbit` (`.cta-secondary-orbit`), `default`, `secondary`, `outline`, `ghost`, `link`. Sizes: `sm`, `default`, `lg`, `icon`. |
| `dialog.tsx` | `@radix-ui/react-dialog` | Centered modal overlay, backdrop blur, escape/overlay close, accessible title & description. |
| `scroll-area.tsx` | `@radix-ui/react-scroll-area` | Custom floating scrollbar thumb; supports `type`, `viewportRef`, `onViewportScroll`, and `viewportClassName` for reactive fade gradients. |
| `select.tsx` | `@radix-ui/react-select` | Styled accessible dropdowns with descriptions & icons (used in whitelist form & admin filters). |
| `sheet.tsx` | `@radix-ui/react-dialog` | Slide-over drawers (`side="left" \| "right"`) for mobile nav, mobile docs TOC, and admin drawers. |
| `tabs.tsx` | `@radix-ui/react-tabs` | Accessible tab panels (used in Quickstart and interactive demos). |
| `accordion.tsx` | `@radix-ui/react-accordion` | Collapsible disclosure groups. |
| `badge.tsx` | Native `<span>` | Status & metadata badges with semantic tone classes. |
| `card.tsx` | Native `<div>` | Surface card wrappers (`Card`, `CardHeader`, `CardContent`, `CardFooter`). |
| `command.tsx` | `cmdk` | Keyboard-navigable command search menu primitives. |
| `input.tsx` | Native `<input>` | Styled form text/email/password inputs. |
| `separator.tsx` | `@radix-ui/react-separator` | Accessible horizontal/vertical hairlines. |
| `table.tsx` | Native `<table>` | Responsive data tables for docs specs and admin lists. |
| `tooltip.tsx` | `@radix-ui/react-tooltip` | Hover/focus tooltips wrapped by root `<TooltipProvider>`. |

---

## 2. Shared Chrome & Conversion Components (`src/components/shared/`)

| Component | Props | Responsibilities |
| --- | --- | --- |
| `Navbar.tsx` | `{ onRequestAccess }` | 64px sticky 3-zone header: Brand Logo (`DeployOSLogo`), Centered Links (`Product`, `Documentation`, `Blog`, `Portfolio`), Theme Toggle + `Request Access` brand CTA. Renders a pure-React DOM-measured sliding blue underline (`data-testid="navbar-active-indicator"`) anchored flush inside the header bottom edge, observing link resizes and webfont `loadingdone`. |
| `Footer.tsx` | `{ onRequestAccess }` | Unified page-matched footer containing `CreatorPortfolioCta`, 4-column brand & links grid, bottom copyright strip, and full-width flat-shaded editorial `DeployOS` background watermark. |
| `CreatorPortfolioCta.tsx` | `{ onRequestAccess }` | Portfolio conversion banner for Yassine CHOURAICHI featuring the official YC logo (`/assets/aistudio/image_2e68fd80.png`), ambient CSS aurora & dot-grid background, `Visit Portfolio` brand CTA, and `Request Access` orbiting secondary CTA. |
| `WhitelistRequestDialog.tsx` | `WhitelistRequestForm`: `{ mode, step, onStepChange, onSubmitted }`; `WhitelistRequestDialog`: `{ open, onOpenChange }` | Full two-step modal and inline landing whitelist application form. Modal mode uses Radix `<ScrollArea type="auto">` inside a flex-constrained body (`flex min-h-0 flex-1 flex-col`) with reactive top/bottom edge fade overlays, smooth step-switch scroll-to-top, and scroll-to-first-invalid-field on validation error. |
| `DeployOSLogo.tsx` | `{ size, showWordmark }` | Crisp inline SVG logomark (`sm`, `md`, `lg`) paired with `DeployOS` wordmark. |
| `ThemeProvider.tsx` | `{ children }` | Manages `light` / `dark` state persisted in `localStorage`, toggles `.dark` class on `<html>`, and exposes `useTheme()`. |
| `CodeBlock.tsx` | `{ code, filename, language, className }` | Monospace terminal/code container with header filename label and one-click copy-to-clipboard feedback. |
| `CommandPalette.tsx` | `{ open, onOpenChange }` | `Cmd+K` / `Ctrl+K` modal search indexing docs, MCP tools, and blog posts via `searchAllContent()`. |

---

## 3. Landing Page Sections (`src/components/landing/`)

- `HeroSection.tsx` — Hero copy, dual CTA bar, interactive VPS status & rollback demo card.
- `PositioningSection.tsx` — Before/After positioning comparison cards.
- `CoreOutcomesSection.tsx` — 4-pillar operational capabilities grid.
- `AiWorkflowSection.tsx` — Interactive 16-tool MCP explorer with group tabs & search + SHA-256 confirmation diagram.
- `PeaceOfMindSection.tsx` — Security layers & operational resilience breakdown.
- `AudienceSection.tsx` — Target builder & founder persona cards.
- `QuickstartSection.tsx` — Tabbed 3-step deployment walkthrough.
- `RoadmapCtaSection.tsx` — v1.0/v2.0 roadmap + inline `#request-access` whitelist form wrapper.

---

## 4. Docs & Blog Components (`src/components/docs/`, `src/components/blog/`)

- `DocsLayout.tsx` — 3-column sticky shell, mobile drawer, left Radix `ScrollArea` sidebar with search filter, right "On This Page" scroll-spy rail, spec summary exporter.
- `DocsContent.tsx` — Structured block renderer (headings, prose, callouts, lists, tables, code blocks) + sequential Previous/Next pagination.
- `BlogIndex.tsx` — Category filter pills, featured hero post card, and responsive article grid.
- `BlogArticle.tsx` — GSAP scroll-linked reading progress bar (`top-16`), article header, rich body renderer, author card, and Read Next recommendations.

---

## 5. Admin Console Components (`src/components/admin/`)

- `AdminAuthGate.tsx` — Initial one-time admin setup screen & password sign-in gate with inline validation.
- `AdminDashboardView.tsx` — KPI metric grid, role/use-case/agent horizontal bar breakdowns, recent clients list, and recent audit activity feed.
- `AdminClientsView.tsx` — Filterable/searchable client table, CSV & JSON export, slide-over Client Detail Drawer with status controls, internal notes editor, direct Email Composer (template presets + webhook dispatch), and per-client email delivery log.
- `AdminSettingsView.tsx` — Password rotation card, Email Contact Webhook configuration & live test-ping tool, optional Firebase Google cloud sync card, and theme controls.

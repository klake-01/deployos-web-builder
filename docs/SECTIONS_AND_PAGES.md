---
owner: project
purpose: Complete route map and section breakdown across landing, docs, blog, and admin
load: L3
tags: [reference, project-docs]
last_verified: 2026-12-09
---
# Sections & Pages Inventory

This document catalogs every page route and section across the public DeployOS website and the private Admin Operations Console.

## Route Map (`src/App.tsx`)

| Path | Page Component | Shell | Description |
| --- | --- | --- | --- |
| `/` | `HomePage` | Public | 8-section product landing page with inline whitelist onboarding |
| `/docs` | `DocsPage` | Public | Documentation portal defaulting to `overview` guide |
| `/docs/:slug` | `DocsPage` | Public | Individual documentation guide (16 guides across 5 sections) |
| `/blog` | `BlogPage` | Public | Engineering blog index with category filter & featured post |
| `/blog/:slug` | `BlogPostPage` | Public | Full engineering article with reading progress bar & Read Next |
| `/my-admin-deployos` | `AdminPage` | Admin | Private operations console (`Dashboard`, `Clients`, `Settings`) |
| `*` | `<Navigate to="/" replace />` | Public | Fallback redirect to landing page |

---

## 1. Landing Page (`/` — `src/pages/HomePage.tsx`)

Structured in 8 tight, purposeful vertical sections with disciplined spacing (`py-10 lg:py-13` cadence):

1. **Hero Section (`HeroSection.tsx`)**
   - Architectural grid backdrop (`.bg-arch-grid`), bold value proposition, primary `Request Access` brand CTA, secondary orbiting `Read Documentation` CTA, and an interactive DeployOS Control Plane preview card showcasing live app health, CPU/RAM metrics, and instant one-click rollback feedback.
2. **Positioning Section (`PositioningSection.tsx`)**
   - Two-column comparison ("The Old Way" vs "The DeployOS Way") contrasting fragmented cloud/DevOps overhead against calm single-VPS self-hosting.
3. **Core Outcomes Section (`CoreOutcomesSection.tsx`)**
   - Feature grid highlighting zero-downtime blue-green rollouts, built-in observability inside `~1.6 vCPU / 1.5 GB RAM`, managed databases, and unified Web + Windows Desktop + MCP interfaces.
4. **AI Workflow Section (`AiWorkflowSection.tsx`)**
   - Interactive showcase of the 16 Zod-validated MCP tools across 4 groups (`Shared`, `Deploy`, `Database`, `Env / Ops`) and the SHA-256 two-step human confirmation flow with 10-minute TTL.
5. **Peace of Mind Section (`PeaceOfMindSection.tsx`)**
   - Operational reliability & security pillars: defense-in-depth layers, encrypted secrets, automated backups, and zero open inbound ports via private tunnel.
6. **Audience Section (`AudienceSection.tsx`)**
   - Persona fit cards tailored for solo builders, indie SaaS founders, small engineering teams, and agencies running client VPS workloads.
7. **Quickstart Section (`QuickstartSection.tsx`)**
   - Tabbed 3-step onboarding walkthrough (VPS Bootstrap, Connect Repository & MCP, Zero-Downtime Ship) with copyable syntax-styled code blocks and `Request Access` trigger.
8. **Roadmap & Whitelist CTA Section (`RoadmapCtaSection.tsx`)**
   - Transparent v1.0 shipped baseline vs v2.0 roadmap, followed directly by the `#request-access` anchor housing the embedded inline `WhitelistRequestForm`.

Followed globally by **`Footer.tsx`**, which embeds **`CreatorPortfolioCta.tsx`** (Yassine CHOURAICHI portfolio conversion card with official YC logo and ambient aurora motion) above the 4-column link grid and flat-shaded editorial `DeployOS` background watermark.

---

## 2. Documentation Portal (`/docs` & `/docs/:slug` — `src/components/docs/`)

Uses a clean, symmetric 3-column desktop architecture (and slide-over drawer on mobile/tablet):

- **Left Navigation Rail (`DocsLayout.tsx`)**:
  - Sticky `h-[calc(100vh-4rem)]` column with live guide filter input, collapsible section groups (`Getting Started`, `Interfaces`, `AI Native Operations`, `Core Engine`, `Platform & Security`), active blue rail indicator, and Radix `<ScrollArea>` with subtle edge fade.
- **Center Reading Column (`DocsContent.tsx`)**:
  - Breadcrumb (`Docs > Section > Guide`), reading time & guide counter (`1 / 16`), semantic content blocks (paragraphs, headings, callouts, bullet lists, tables, code blocks with copy button, interactive MCP tool tables), and Previous/Next sequential pagination cards.
- **Right Contextual Rail (`DocsLayout.tsx`)**:
  - Live reading percentage bar, scroll-spy "On This Page" heading links, and quick page actions (`Copy page link`, `Export v1.0 Spec Summary`, `Back to top`, creator portfolio link).

---

## 3. Engineering Blog (`/blog` & `/blog/:slug` — `src/components/blog/`)

- **Blog Index (`BlogIndex.tsx`)**:
  - Header summary, interactive category filter tabs (`All`, `Architecture`, `AI Operations`, `Security`, `DevOps`), highlighted Featured Article card, and clean multi-column article grid.
- **Blog Article (`BlogArticle.tsx`)**:
  - Fixed GSAP-driven reading progress bar anchored flush at `top-16` right below the sticky 64px header, article metadata, author byline + copy link button, structured rich prose & code snippets, and a 2-card "Read Next" footer strip.

---

## 4. Private Admin Operations Console (`/my-admin-deployos` — `src/pages/AdminPage.tsx`)

Completely isolated from public navigation with a minimalist left rail, sticky top bar (refresh + theme toggle), and 3 core tabs:

1. **Auth Gate (`AdminAuthGate.tsx`)**:
   - Dynamically renders **First-Run Admin Setup** (when `configured === false`) or **Admin Sign In** (when configured).
2. **Dashboard Tab (`AdminDashboardView.tsx`)**:
   - 4 primary KPI stat cards (Total Requests, Pending Review, Approved, 7-Day Activity + Approval Rate), horizontal distribution breakdowns (Roles, Use Cases, AI Coding Agents), Recent Whitelist Requests quick list, and Recent Audit Activity stream.
3. **Clients List Tab (`AdminClientsView.tsx`)**:
   - Status filter pills with live counts (`All`, `Pending`, `Approved`, `Waitlisted`, `Archived`), instant search bar, CSV/JSON export, client directory cards/table, and an expandable Client Detail Drawer featuring:
     - Full client profile & stack summary.
     - Status selector (`pending`, `approved`, `waitlisted`, `archived`) & internal admin notes editor.
     - **Direct Client Email Composer** powered by the configured Email Contact Webhook (with quick templates: `Approval Invite`, `Waitlist Update`, `Follow Up`, plus live delivery history log).
     - Permanent delete action with confirmation.
4. **Settings Tab (`AdminSettingsView.tsx`)**:
   - **Administrator Password Security**: rotate password with current password verification (or env-managed notice if `ADMIN_PASSWORD` is set).
   - **Email Contact Webhook Configuration**: HTTPS endpoint URL, optional HMAC-SHA256 signing secret, sender name, reply-to email, new-request alert toggle, and live `Send Test Ping` diagnostic action.
   - **Optional Cloud Sync**: connect/disconnect verified Google Firebase Admin session.
   - **Workspace Theme**: light/dark appearance switch.

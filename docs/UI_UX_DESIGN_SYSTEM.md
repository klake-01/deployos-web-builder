---
owner: project
purpose: Design tokens, typography, motion rules, and accessibility standards
load: L3
tags: [reference, project-docs]
last_verified: 2026-12-09
---
# UI & UX Design System

DeployOS follows a crisp, calm, high-contrast engineering aesthetic modeled after top developer infrastructure platforms: minimal chrome, disciplined vertical rhythm, unmistakable primary actions, and zero visual clutter.

## 1. Color Tokens (`src/index.css`)

Defined via Tailwind CSS v4 `@theme` and CSS custom properties on `:root` and `.dark`:

| Token | Light Mode | Dark Mode | Usage |
| --- | --- | --- | --- |
| `--background` | `#FFFFFF` | `#090D16` | Page canvas, footer backdrop, docs background |
| `--surface` | `#F8FAFC` | `#0F172A` | Alternating quiet bands, admin shell background |
| `--card` | `#FFFFFF` | `#0D1322` | Elevated cards, dialogs, drawers |
| `--foreground` | `#0F172A` | `#F8FAFC` | Primary headings & high-contrast body text |
| `--muted-foreground` | `#64748B` | `#94A3B8` | Supporting prose, captions, secondary labels |
| `--primary` | `#2563EB` | `#3B82F6` | Brand cobalt blue, primary CTAs, active nav bar |
| `--accent` | `#0EA5E9` | `#38BDF8` | Sky highlight in orbiting borders & dark accents |
| `--border` | `#E2E8F0` | `#1E293B` | Crisp 1px structural dividers |

## 2. Typography Scale

- **UI & Headings (`--font-sans`)**: `Inter`, system sans-serif fallback. Headings use tight editorial tracking (`letter-spacing: -0.025em`) and `text-wrap: balance`.
- **Technical & Metrics (`--font-mono`)**: `JetBrains Mono` for code blocks, CLI snippets, MCP tool names, API paths, and IDs. Numeric KPIs use `.tabular-nums` (`font-variant-numeric: tabular-nums`) to prevent layout jitter.
- **Footer Watermark**: `Plus Jakarta Sans` (`font-extrabold`) rendered as a flat-shaded top-to-bottom vertical gradient background watermark inside the footer container (never a separate section below the footer).

## 3. Spacing & Layout Rhythm

- **Header Height**: Strictly `64px` (`h-16`), sticky at `top-0 z-40`. Any sub-header progress bar (e.g. `BlogArticle` reading progress bar) anchors flush at `top-16` (`64px`).
- **Max Content Widths**:
  - Marketing & Blog: `max-w-6xl` (`1152px`) centered with `px-4 sm:px-6`.
  - Documentation 3-column workspace: `max-w-[1360px]`.
  - Whitelist Modal Dialog: `max-w-[640px]`, `max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)]`.
- **Tight Vertical Cadence**:
  - Landing page sections use `py-10 lg:py-13` (compact, connected transitions with zero dead whitespace voids).
  - Docs and Blog pages use `py-6 lg:py-8` to `py-8 lg:py-11`.
  - Footer uses `pt-10 pb-8` seamlessly matching `--background` (`bg-white dark:bg-[#090D16]`).

## 4. Signature Interaction Patterns

### A. Unified CTA Button System (`src/components/ui/button.tsx` + `src/index.css`)
- **Primary Brand CTA (`variant="brand"` / `.cta-primary`)**: Bold cobalt vertical gradient (`#2563EB -> #1D4ED8`), subtle top inner highlight, soft blue elevation shadow, and a diagonal glossy sheen sweep (`::after`) on hover.
- **Secondary Orbiting CTA (`variant="secondaryOrbit"` / `.cta-secondary-orbit`)**: Crisp neutral surface surrounded by a 2px transparent border driven by a CSS `@property --cta-orbit-angle` `conic-gradient` rotating continuously (`3.2s linear infinite`) in DeployOS brand blue (`#2563EB` -> `#0EA5E9`).

### B. Header Active Indicator (`src/components/shared/Navbar.tsx`)
- A single `2px` cobalt/sky bar (`data-testid="navbar-active-indicator"`) anchored at `bottom-0` strictly **inside** the 64px header frame (`top: 62px`, `bottom: 64px`).
- Dynamically measures the active `<Link>` width and offset via `getBoundingClientRect()`, `ResizeObserver` on both `<nav>` and each nav link, plus `document.fonts` `loadingdone` listeners.
- Snaps instantaneously on first paint without sliding from `0`, then glides smoothly (`transform` + `width`, `300ms cubic-bezier(0.22, 1, 0.36, 1)`) when switching between Product, Documentation, and Blog.

### C. Custom Scrolling UX (`src/components/ui/scroll-area.tsx`)
Used identically across the **Documentation Left Sidebar** and the **Whitelist Request Modal**:
- Radix `<ScrollArea type="auto">` hides ugly OS native scrollbars and renders a slim `w-2` floating rounded thumb only when content overflows.
- Inside flexible modal containers (`max-h-[...]`), the scroll wrapper, `ScrollArea` root, and `ScrollAreaViewport` all use `flex min-h-0 flex-1 flex-col` so overflow is constrained cleanly on compact screens (e.g., 560px–720px laptop viewports).
- Dynamic top and bottom CSS gradient masks (`scrollEdges.top` / `scrollEdges.bottom`) fade softly at the scroll boundaries whenever additional content exists above or below.
- `overscroll-contain scroll-smooth` prevents scroll chaining to the underlying page.

## 5. Accessibility & Copy Standards

- **Zero-Hyphen Copy Rule**: All user-facing prose avoids em-dashes (`—`), en-dashes (`–`), and CSS automatic word hyphenation (`hyphens: none` globally), enforced by automated tests in `src/utils/search.test.ts`.
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` globally disables transitions/animations and parks `.cta-secondary-orbit` at a static `135deg` angle.
- **Keyboard & Semantic Controls**: Native `<button>`, `<a>`, `<input>`, and ARIA labels on all icon-only controls (`aria-label`, `aria-current="page"`, `aria-invalid`, `role="alert"`).

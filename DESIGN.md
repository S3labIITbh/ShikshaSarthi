# ShikshaSarthi — Light Classic Semantic Design System
*Stitch-compatible Design System for Educational Analytics, Examination Management & Student Mastery*

## 1. Visual Atmosphere & Philosophy
- **Density:** Cockpit Balanced (Density 7/10) — Space-efficient, maximum data visibility for teachers managing large cohorts without visual clutter.
- **Atmosphere:** Light Classic Institutional — Authoritative, calm, academic elegance inspired by high-end research libraries and modern institutional dashboards.
- **Variance:** Offset Structured (Variance 4/10) — Clean, dependable grid hierarchies with focused accent panels and asymmetric KPI callouts.
- **Motion:** Restrained & Fluid (Duration 150ms–250ms) — Subtle ease-out hover elevation, crisp tab transitions, and smooth SVG polygon morphs.

## 2. Color Palette & Roles
Strict adherence to high-contrast Light Classic guidelines. No generic purple/neon glows. Pure black (`#000000`) is strictly banned.

| Semantic Role | Hex Code | Purpose & Accessibility |
| :--- | :--- | :--- |
| **Canvas Background** | `#F8FAFC` | Slate-50: Crisp, clean base that reduces glare during long evaluation sessions. |
| **Surface Card** | `#FFFFFF` | Elevated white card with `border-slate-200/80` and subtle tinted shadow. |
| **Primary Navy** | `#1E40AF` | Blue-800: Core institutional identity, primary navigation, headers, brand mark. |
| **Primary Accent** | `#2563EB` | Blue-600: Active states, primary action buttons, radar chart student line. |
| **Text Primary** | `#0F172A` | Slate-900: High contrast headings and critical figures (WCAG AAA 14:1+). |
| **Text Muted** | `#475569` | Slate-600: Secondary descriptions, micro-copy, axis labels (WCAG AA 5.8:1). |
| **Critical / Vulnerable** | `#DC2626` | Red-600: Weak subjects (<33% or <45%), attendance alerts (<75%), failed terms. |
| **Critical Light Pill** | `#FEF2F2` | Red-50: Background fill for weak subject alerts and remedial badges. |
| **Warning / Attention** | `#D97706` | Amber-600: Moderate attendance warning, declining trajectories. |
| **Success / Mastery** | `#059669` | Emerald-600: 1st division marks, high attendance (≥85%), syllabus mastery. |
| **Success Light Pill** | `#ECFDF5` | Emerald-50: Background fill for distinction badges and pass confirmation. |

## 3. Typographic Architecture
- **Font Stack:**
  - Headings: `Plus Jakarta Sans`, `Inter`, system-ui (tight letter-spacing `-0.025em`, font-weight 600–700).
  - Body: `Inter`, system-ui (font-weight 400–500, line-height 1.55).
  - Data / Metrics / Roll Numbers: `JetBrains Mono`, `ui-monospace` (font-weight 600, tabular-nums).
- **Hierarchy:**
  - Page Title: `24px` (`text-2xl`), `font-bold`, `tracking-tight`, `#0F172A`.
  - Section Title: `16px` (`text-base`), `font-bold`, with paired Lucide SVG icon.
  - Micro Header: `11px` (`text-[11px]`), `font-bold`, uppercase, `tracking-wider`, `#64748B`.
  - Metric Big Value: `28px` (`text-2xl`), `font-bold`, `font-mono`, `#0F172A`.

## 4. Component Stylings
- **KPI Metric Tiles:**
  - Subtle `border border-slate-200/80`, `rounded-xl`, `bg-white`, `p-4`.
  - Top row: Muted label + soft-tinted icon badge.
  - Middle: High-contrast monospace metric value + subtitle.
  - Bottom: Micro-comparison vs class baseline.
- **Weak Subject Highlights:**
  - Formatted as high-contrast focused alert pill: `bg-rose-50 text-rose-800 border border-rose-200 px-2.5 py-1 rounded-lg text-xs font-semibold`.
  - Display strictly the single **weakest subject** per student to prevent cognitive overload.
- **Subject-by-Subject Weak Student Roster:**
  - Tabbed subject switcher with student count chips (e.g. `Physics (23 weak)`).
  - Sorted by lowest marks first (most vulnerable at top).
  - Explicit diagnostic tag (`Chronic Absenteeism` vs `Concept Deficit`).
  - Actionable recommendation for immediate teacher intervention.
- **Radar / Spider Chart:**
  - Background grid: `#CBD5E1` dashed lines (`strokeDasharray="3 3"`).
  - Class Average Polygon: `#64748B` neutral baseline with `0.15` fill opacity.
  - Student Individual Polygon: `#2563EB` royal blue with `0.45` fill opacity.
- **Buttons & Interactive Controls:**
  - Tactile push feedback: `active:scale-[0.98] transition-all duration-150`.
  - Visible focus ring for accessibility: `focus-visible:ring-2 focus-visible:ring-blue-500`.

## 5. Anti-Patterns Avoided (Zero AI Slop)
- ❌ No sloppy emojis as status icons — replaced with crisp SVG Lucide icons.
- ❌ No purple/neon gradients or neon button glow effects.
- ❌ No generic "Student is doing well" placeholder text — all metrics derived from real CBSE/State Board marksheets and attendance.
- ❌ No cluttered tables displaying both strongest and weakest simultaneously — laser focus on each student's single weakest subject.

# UI Style Guide

A reference for keeping new UI consistent with the current app styling. Values are derived from the existing layout in `src/index.css` and `src/App.jsx`.

## Core Tokens
- **Font family:** Space Grotesk, system-ui fallback. Always load `https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap`.
- **Base text color:** `#e2e8f0` (Tailwind `slate-200/100` range depending on element state).
- **Backgrounds:**
  - Page: `#0b1224` (or Tailwind `slate-950` base).
  - Gradient shell: `bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950`.
  - Panels/cards: `bg-slate-900/60` with `border border-slate-800` and `shadow-lg shadow-black/30`.
- **Accent:** Amber (`#fbbf24`) for highlights/active states. Use `text-amber-300`, `bg-amber-400`, `border-amber-300` for primary accents.
- **Radii:** Rounded containers `rounded-2xl`; interactive controls `rounded-xl`.
- **Shadows:** Soft glow `shadow-lg shadow-amber-500/30` for active, `shadow-lg shadow-black/30` for surfaces.
- **Spacing rhythm:** Outer container `px-4 pb-10 pt-8` with `max-w-5xl` and `mx-auto`. Section padding `p-6`. Nav paddings `px-4 py-3` on links; `px-3 py-3` on nav bar.
- **Typography scale:**
  - Page title / brand: `text-xl font-semibold tracking-[0.24em]`.
  - Nav links: `text-base font-semibold tracking-wide`.
  - Body: default text; prefer `text-sm`–`text-base` depending on density.

## Global Structure
- Wrap pages with `min-h-screen` and the gradient background.
- Use a centered shell: `mx-auto max-w-5xl px-4 pb-10 pt-8`.
- Main content lives inside a panel: `rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg shadow-black/30`.

## Navigation Pattern
Use this pattern for top-level navigation and pill controls.

```jsx
const navBase = "flex-shrink-0 whitespace-nowrap px-4 py-3 rounded-xl text-base font-semibold tracking-wide transition-colors duration-200 border";
const navActive = "bg-amber-400 text-slate-900 border-amber-300 shadow-lg shadow-amber-500/30";
const navIdle = "border-slate-800 bg-slate-900/60 text-slate-200 hover:bg-slate-800 hover:text-white";
```

Apply `navActive` when selected; otherwise use `navIdle`. Keep nav wrapped in a blurred container: `rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-sm shadow-lg shadow-black/30` with horizontal scroll support (`overflow-x-auto` and `scrollbar-hide`).

## Panels & Cards
- Container: `rounded-2xl border border-slate-800 bg-slate-900/60 shadow-lg shadow-black/30`.
- Padding: `p-6` for primary panels, `p-4` for nested cards.
- Use subtle dividers via borders instead of hard lines when possible.

## Typography Usage
- Headings: keep bold weights (`font-semibold`/`font-bold`). For small section titles, use `text-sm uppercase tracking-[0.12em] text-slate-400`.
- Body text: `text-slate-200` on dark backgrounds; lighten to `text-slate-100` for emphasis.
- Muted text/labels: `text-slate-400`–`text-slate-500`.

## Buttons & Pills
- Primary: `bg-amber-400 text-slate-900 border border-amber-300 rounded-xl font-semibold shadow-lg shadow-amber-500/30 hover:bg-amber-300 transition-colors`.
- Secondary / ghost on dark: `bg-slate-900/60 border border-slate-800 text-slate-200 hover:bg-slate-800 hover:text-white rounded-xl font-semibold shadow-black/30 transition-colors`.
- Sizing: `px-4 py-3` for primary actions; `px-3 py-2` for compact.

## Forms & Inputs
- Field wrapper: `bg-slate-950/50 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 shadow-inner shadow-black/20 focus-within:border-amber-300 focus-within:shadow-amber-500/30 transition`.
- Label: `text-sm font-semibold text-slate-300`.
- Helper text: `text-xs text-slate-500`.

## Tables / Lists
- Row container: `rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 transition-colors`.
- Headers: `text-xs uppercase tracking-[0.14em] text-slate-400` with `pb-2` and subtle bottom border (`border-b border-slate-800`).
- Cells: `text-sm text-slate-200` with `py-3 px-4`.
- Selected / focus: add `outline outline-2 outline-amber-300/60` or active accent background.

## Chips / Status Badges
- Neutral: `bg-slate-900/70 text-slate-200 border border-slate-800 rounded-full px-3 py-1 text-xs font-semibold`.
- Success: `bg-emerald-500/20 text-emerald-200 border border-emerald-400/40`.
- Warning: `bg-amber-500/25 text-amber-100 border border-amber-300/50`.
- Danger: `bg-rose-500/25 text-rose-100 border border-rose-300/50`.

## Layout Helpers
- Use `gap-4`–`gap-6` for grids and stacks.
- Keep sections within `max-w-5xl`; for full-width tables or charts, consider `max-w-6xl` but maintain horizontal padding.
- Maintain vertical rhythm with `mt-8` between header and content areas.

## Accessibility & Motion
- Provide visible focus: `focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300/80 focus-visible:outline-offset-2`.
- Respect reduced motion: keep transitions at `duration-200` and avoid large animations by default.

## Quick Templates
- **Page shell:**

```jsx
<div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
  <div className="mx-auto max-w-5xl px-4 pb-10 pt-8">
    {/* Page content here */}
  </div>
</div>
```

- **Panel:**

```jsx
<section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg shadow-black/30">
  {/* Content */}
</section>
```

- **Primary button:**

```jsx
<button className="bg-amber-400 text-slate-900 border border-amber-300 rounded-xl font-semibold shadow-lg shadow-amber-500/30 px-4 py-3 hover:bg-amber-300 transition-colors">
  Action
</button>
```

- **Ghost button:**

```jsx
<button className="bg-slate-900/60 border border-slate-800 text-slate-200 hover:bg-slate-800 hover:text-white rounded-xl font-semibold shadow-black/30 px-4 py-3 transition-colors">
  Secondary
</button>
```

## Usage Notes
- Default to Tailwind classes defined above; avoid introducing new fonts or color families unless extending this guide.
- Keep accent usage intentional—reserve amber for primary CTAs, active states, and brand marks.
- Prefer translucent dark surfaces (`/60`–`/70` opacity) with subtle borders for depth instead of solid blocks.
- Maintain generous tracking for labels that act as identifiers (e.g., brand mark uses `tracking-[0.24em]`).
- Keep layouts breathable; avoid edge-to-edge content without padding.

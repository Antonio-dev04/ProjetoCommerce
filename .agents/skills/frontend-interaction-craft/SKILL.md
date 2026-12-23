---
name: frontend-interaction-craft
description: >-
  Playbook and component reference for high-craft UI/UX micro-interactions and
  motion design in ProjetoCommerce. Activate when building, refining, or
  reviewing any frontend screen, interactive control, loading state, modal,
  menu, or form in ProjetoCommerce.
---

# Frontend Interaction Craft — ProjetoCommerce

Use this skill whenever creating or updating UI in `ProjetoCommerce`. All core primitives live in `src/components/ui/` and share motion tokens in `src/app/globals.css`.

## Core Component Catalog (`src/components/ui/`)

1. **`ConfirmPulseButton`** (*Pulse to confirm*)
   - Use for Save, Submit, Publish actions.
   - Props: `onConfirm`, `idleLabel`, `confirmedLabel`, `idleIcon`, `className`, `durationMs`.
   - Behavior: SVG checkmark draws via `stroke-dashoffset` + radial pulse ring (`pc-confirm-pulse`) + spring pop.

2. **`ExpandablePanel`** (*Expand the same element*)
   - Use for inline drawers, review composers, expandable rows, or progressive disclosure inside cards.
   - Implementation: CSS `grid-template-rows: 0fr -> 1fr` with `overflow-hidden` inner wrapper and smooth opacity/translate settlement so layout stays continuous.

3. **`BlurIconSwap`** (*Crossfade icons with scale + blur*)
   - Use for any 2-state icon button (`Copy <-> Check`, `Menu <-> X`, `Lock <-> Unlock`, `Sun <-> Moon`).
   - Implementation: Both icons overlap in a fixed-size box; active state has `opacity-100 scale-100 blur-0`, inactive has `opacity-0 scale-75 blur-[3px]`.

4. **`RubberBandContainer`** (*Rubber band past the edge*)
   - Use for horizontal card strips, shortcut bars, or scrollable carousels.
   - Implementation: Pointer/wheel overscroll at start/end applies damped rubber-band transform `sign * maxPull * (1 - exp(-abs / stiffness))` and springs back on release.

5. **`MaskReveal`** (*Reveal with masks*)
   - Use for hero banners, section headers, and high-value content cards on entry.
   - Implementation: `clip-path: inset(0 0 100% 0)` (or directional wipe) transitioning to `inset(0 0 0% 0)` with custom easing `cubic-bezier(0.22, 1, 0.36, 1)`.

6. **`FocusStage`** (*Stage the focus*)
   - Use for modals, drawers, and focused dialogs.
   - Implementation: Dims and softly blurs the backdrop (`bg-slate-950/40 backdrop-blur-[2px]`) and gently elevates the focused panel so competing background elements step back.

7. **`SquashToggle`** (*Toggle squash*)
   - Use for all boolean switches instead of plain HTML checkboxes.
   - Implementation: While transitioning (`isAnimating`), the thumb stretches horizontally (`w-6` vs `w-4`) toward the travel direction and settles back to a crisp circle with spring timing.

8. **`HoldToConfirmButton`** (*Hold to confirm*)
   - Use for destructive actions (remove from watchlist, delete simulation, cancel order).
   - Implementation: `requestAnimationFrame` progress loop fills a left-to-right background overlay while pointer or `Space`/`Enter` is held (~750ms). Releasing early drains progress back smoothly so accidental taps never trigger deletion.

9. **`MagneticButton`** (*Magnetic button*)
   - Use sparingly on 1–2 primary hero or detail CTAs per screen.
   - Implementation: Pointer position relative to button center offsets the outer surface by `dx * 0.16, dy * 0.22` and the inner label wrapper by `dx * 0.08, dy * 0.1` (parallax depth), springing back smoothly on `pointerleave`.

10. **`GlideTabs`** (*Tab pill glide*)
    - Use for segmented controls and tabs (`Watchlist | Simulações`, Marketplace filters, Tax Regime selector).
    - Implementation: Measures active button `offsetLeft` and `offsetWidth` relative to the track. When moving right, `right` uses a fast curve and `left` lags slightly; when moving left, `left` leads and `right` catches up — producing an organic stretch-and-glide pill.

11. **`SkeletonHandoff`** (*Skeleton handoff*)
    - Use whenever content hydrates (`!hydrated`) or loads asynchronously (`Suspense`).
    - Implementation: Cross-reveals the real children with a synchronized shimmer sweep (`clip-path` wipe + moving highlight sheen) instead of a hard binary swap.

12. **`ProgressMorphButton`** (*Button to progress*)
    - Use for actions that consume credits, sync/upload, or run batch operations (e.g., unlocking a supplier contact).
    - Implementation: Button container smoothly collapses vertically into a sleek track bar while animating progress `0% -> 100%` with tabular percentage, then expands into the completed/ready state.

13. **`OriginAwareMenu`** (*Origin-aware menu*)
    - Use for contextual `"..."` action menus. Always enforce **Hick's Law** (3–4 curated actions max).
    - Implementation: Computes `transform-origin` directly on the corner adjacent to the trigger (`origin-top-right`, `origin-top-left`, etc.) and scales smoothly from `0.86` with blur-free sharpness.

14. **`ExpandableSearch`** (*Search expand*)
    - Use for compact header or toolbar searches with keyboard shortcut hints (`⌘K` or `/`).
    - Implementation: Compact button smoothly expands width into a full input field as the magnifying glass slides cleanly to the leading edge.

15. **`VelocitySlider`** (*Velocity tilt*)
    - Use for numeric range sliders (target margin %, alert drop %).
    - Implementation: Tracks pointer horizontal velocity `vx` and drives a damped spring angle (`-22deg` to `+22deg`) on the floating value bubble positioned above the thumb.

16. **`LiquidHeartButton`** (*Liquid heart*)
    - Use for Watchlist / Favorite toggles.
    - Implementation: Dual-layer SVG heart with an animated sine-wave `<path>` inside a `<clipPath>` rising from bottom to top, sloshing side-to-side, and settling full with an optimistic instant response (< 50ms Doherty Threshold).

## Decision Rules Before Shipping Any UI

- **Frequency check:** Will the user trigger this 20+ times in a session? Keep transition `<= 90ms` or instant.
- **Target check (Fitts):** Are primary and close targets at least `40px` tall and close to the reading flow?
- **Choice check (Hick):** Does any menu exceed 4 items? Trim or group it.
- **Latency check (Doherty):** Does every click reflect visibly in `< 100ms` (well under 400ms)?
- **Accessibility check:** Does it work via keyboard (`Tab`, `Enter`, `Space`, `Escape`) and honor `prefers-reduced-motion: reduce`?

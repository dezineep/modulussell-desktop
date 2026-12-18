> **Note (18 Dec 2026):** `docs/` (01–04) is newer and wins where this file disagrees. In particular: customer dues ARE now designed (customer flow only), first-layer pop-up buttons are 16/32 · 16px, and spacing must use 4/8/16/24/32 tokens.

# Sell desktop prototype — build notes (for everyone working in this folder)

Goal: pixel-exact React prototype of the Sell **desktop** Figma screens.
Figma file key `FBuShw2V6BDtlsMePanuS7`, page "Sell Web App Version", root section `3150:27696`.

## Stack
- Vite + React 18 + TypeScript + **Tailwind v4** (`@tailwindcss/vite`). Tailwind is used so the
  Figma MCP output (React + Tailwind with exact arbitrary values) can be used nearly verbatim.
- Dev server: `npm run dev` → http://localhost:5560 (launch config name `sell-desktop`).
- Routing: `src/nav.tsx` — `useNav().go(route, { toast? })`, hash routes `#/home`, `#/newbill`, `#/products`, `#/orders` plus placeholder tabs `#/customers`, `#/offers`, `#/expenses`, `#/reports`, `#/buystore`, `#/delivery`, `#/help`.
- `Stage` (src/nav.tsx) = fixed 1440-wide artboard, `height` prop (1024 default; Products/Add product frames are 1032).
  Everything inside is positioned in **Figma frame coordinates**.

## Responsive layout (user's rule — the prototype must fill any window and scale with the screen)
- `Stage` fills the whole browser window and scales the UI with the device: scale = min(window width / 1440,
  window height / 800). So the 1440-wide Figma layout always spans the window width (bigger screens → bigger
  text, buttons, cards), and the logical canvas is >= 1440 wide and >= 800 tall (`useStage()` gives
  `{ width, height, frameHeight, scale }`). At exactly 1440×1024 / 1440×1032 the scale is 1 and must match Figma.
- Because the canvas can be shorter than the Figma frame, page layout must be fluid AND scroll: anchor to edges
  (`left-[290px] right-[16px] top-[16px] bottom-0`), and put long content (tables, grids) in a
  `flex-1 min-h-0 overflow-y-auto no-scrollbar` area. Sidebar.tsx tightens its gaps below 960px canvas height.
- Overlays: `absolute inset-0` (covers the whole stage).
- Centred pop-ups positioned in Figma frame coordinates (`left-[160px] top-[116px]` …) must be wrapped in
  `<FrameBox>` from src/nav.tsx — a 1440 × frameHeight box centred in the stage. It measures the pop-ups inside
  and shifts / shrinks them so they always fit a shorter canvas.
- Toasts: `left-[290px] bottom-[24px]`. Floating bottom-centre pills: `left-1/2 -translate-x-1/2 bottom-[..]`.
- Test at 1440×1024 (must match Figma exactly), a laptop browser window such as 1868×970 (everything bigger,
  nothing cut off, pop-ups fully visible) and a wide one such as 2560×1300.

## Shared components (already built — reuse, don't duplicate)
- `src/components/Sidebar.tsx` — `<Sidebar />` (no props): Web/Sidebar 3258:67423, absolute at (16,16), 258 wide. The active tab
  follows the route (`newbill` counts as Orders); the active item uses its nav-filled icon (3631:72747) tinted navy, or maroon
  for the BUY tone (BUY Store, Delivery). Every tab navigates; tabs without a Figma screen open `screens/placeholder/Placeholder.tsx`.
- `src/components/ui/TabSwitcher.tsx` — Tab switcher 2575:15254 (lavender track, white selected pill). Used by Home
  (Profit / Sales / Expenses), checkout (Single / Split payment), Orders (Online / Offline, `memory="orders-channel"`)
  and every Add-product `Segmented` (which now wraps it). Never build a one-off two-option switcher.
- `src/components/ui/SlidingPill.tsx` — `useSlidingPill(value, memory?)` + `<SlidingPill>`: the selection background
  glides to the option marked `data-pill={value}` (track `relative`, options `relative`). `memory` keeps the last value
  across remounts so the slide still plays (Sidebar uses `'sidebar'`; route changes remount it). Used by TabSwitcher,
  Sidebar, New bill list/grid, Home range, ₹/% and Gram/Kg switches. Text colours use `transition-colors duration-200`;
  sidebar outline ↔ filled icons cross-fade.
- `src/components/TopBar.tsx` — Web/Top Bar · v3 (51px). Props: title, subtitle, onBack, search, upgrade (default on),
  calculator, notifications (default on), onCalculator, right (extra nodes before the chips).
  Main content column sits at x=290, y=16, width 1132–1134 (check your frame's `Content` node).

## Workflow per screen
1. `get_metadata` / `use_figma` (read-only) to find child node IDs; frames are usually too big for one
   `get_design_context`, so call it on the sub-blocks (Content, modal, pill …). Always pass
   `skillNames: "figma-design-to-code"` and use `excludeScreenshot: true` after the first look to save context.
2. Paste the returned JSX into your `.tsx` file (keep the full `https://www.figma.com/api/mcp/asset/...` URLs
   as string literals — no string concatenation), then run:
   `node scripts/localize.mjs src/screens/<your file>.tsx`
   It downloads every asset into `public/figma/` and rewrites the URLs to `/figma/<id>.<ext>`, and strips
   Figma's fake font-family classes (`font-['Plus_Jakarta_Sans:Medium']`), so the global Plus Jakarta Sans + weight classes apply.
   Never leave temporary Figma URLs in code. Never use a screenshot as an implementation asset.
3. Convert the root `size-full` / absolute frame wrappers into real positions in the Stage (use the x/y/w/h from metadata).
   Remove `motion` imports (no motion lib installed) — reproduce keyframe animations in CSS when `get_motion_context` gives them.
4. Make interactive bits real (buttons → onClick, inputs where sensible), and wire to the next screen state.
5. Verify in the browser preview (resize to 1440×1024 or 1440×1032) against `get_screenshot` of the same node. Fix diffs.

## House rules (from the user)
- Font Plus Jakarta Sans; navy `#261F8E` primary; lavender surfaces; white sidebar card.
- Pop-up footers: divider on top, keyboard hints on the left, PG/Button actions on the right, buttons 16/32 padding (51px tall).
- Pop-ups open over a dimmed page (use the Overlay rectangle colour/opacity from the Figma frame).
- Toasts: bottom-left, x=290, 24px above bottom, PG/Toast style (close icon only).
- Icons only from the library assets (pg-icon / hg-icon SVGs from Figma) — never text symbols like ✓ × ← →.
- No dues/credit, no "Pay later".
- Add product modals sit over the Products page (07c grid) with a dark overlay.
- Purchase orders are offered after saving as a skippable sheet (6a: Skip / Create purchase order) → 6b receipt → 7 toast.

## Code quality (user's rule)
- Keep the code well optimised: no copy-pasted blocks. Anything used more than once (rows, chips, buttons,
  pop-up shell, footers, keyboard hints, tiles, steppers, icons layers…) becomes a component with props, and
  repeated data (table rows, product tiles) is a typed array rendered with `.map()`.
- Strip Figma noise when pasting: `data-node-id`, `data-name`, `[word-break:break-word]`, `content-stretch`,
  redundant `relative`, wrapper divs that only hold one `<img>` (use `<img className="block size-[..]">`).
- Shared building blocks that several flows need (PG/Button, pop-up footer with Kbd hints, Overlay, Kbd, Toast)
  go in `src/components/ui/` — check there first; if you create one, keep it generic and mention it in your report.

## File ownership (avoid editing other people's files)
- `src/App.tsx`, `src/nav.tsx`, `src/components/*`, `src/screens/home/*` — lead session.
- `src/screens/newbill/*` except `checkout/` — New bill agent (pick items, scanner, quick bill).
- `src/screens/newbill/checkout/*` — Checkout agent.
- `src/screens/products/*` except `addproduct/stock/` and `addproduct/finish/` — Products agent.
- `src/screens/products/addproduct/stock/*`, `src/screens/products/addproduct/finish/*` — Stock/finish agent.
- `src/components/ui/Button.tsx, Kbd.tsx, PopupFooter.tsx, Overlay.tsx` — Checkout agent; `src/components/ui/Toast.tsx` — Stock/finish agent.
- `src/screens/products/addproduct/parts/*` (shared form pieces: fields, segmented switch, separators, choice chips) — Products agent.
- If you need a shared change in someone else's file, write it in your final report instead of editing.

## New Order pop-up, graph, motion (2026-11-27)
- New Order (`#/newbill`) is a pop-up, not a page: App keeps the previous page (`base` in NavCtx) mounted and renders
  NewBill in `<Stage overlay>` (transparent, z-30, no second `#stage-portal`). Close = `go(base)`. Sidebar/Placeholder
  read `base` while New Order is open.
- New Order uses compact tiles (`ProductTile compact`: 7 columns × 138, 100px image, 13px name, 0.8× action).
- Cart pill ⇄ Bill items sheet morph with the View Transitions API (`morph()` in NewBill.tsx, `view-transition-name:
  cart-morph` on whichever of the two is showing; CSS in index.css). Falls back to an instant toggle.
- `.stepper-in` (pill grows right from the + width), `.qty-pop` (number rolls in, keyed on qty), `.add-in`.
- Home graph is live SVG (`home/EarningsChart.tsx`) with dummy data per metric × range; `useTween` eases points, axis
  step and total. Keep the Figma plot geometry (676×225, grid rows at 218.36 − n·70.57).
- Calculator popover keeps Figma's share of the screen (scale = stage height / 1024, min 0.7) and listens to the
  keyboard (ignored while typing in an input).

## Shared header + Products refresh (2026-11-27)
- `components/TopBar.tsx` is the Figma `Web/Top Bar · v3` (3150:27698) for every page. Its props mirror the Figma
  component properties: `onBack` (Show back), `search`, `calculator`, `notifications`, `upgrade`, `title`, `subtitle`,
  plus `avatar` (initials, default "SD"; `null` hides it) and `right` for page extras. Never rebuild a page header.
- The calculator popover moved to `components/CalculatorPopover.tsx` and is owned by TopBar (rendered through
  StagePortal), so `calculator` alone gives a working calculator on any page. The toggle button carries
  `data-calc-toggle` so the popover's outside-click doesn't fight it.
- Products grid (Figma 3185:32447): 7 × 148 cards, 112px photo (object-cover, r10), round print button, 13px name,
  15px semibold #555 price; 21 per page; footer pinned 24px above the content bottom. Photos are per product
  (`img` in products/data.ts → public/figma/prod-*.jpg, resized from the Figma fills).


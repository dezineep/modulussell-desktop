> **Note (18 Dec 2026):** `docs/` (01–04) is newer and wins where this file disagrees. In particular: customer dues ARE now designed (customer flow only), first-layer pop-up buttons are 16/32 · 16px, and spacing must use 4/8/16/24/32 tokens.

# Sell · Desktop prototype

Clickable React prototype of the Sell desktop web app, built from the Figma file `FBuShw2V6BDtlsMePanuS7`
(page "Sell Web App Version", section `3150:27696`).

## Run
```
npm install
npm run dev        # http://localhost:5560
```
Or use the `sell-desktop` entry in `.claude/launch.json`.

## Flows
| Flow | Start | Path |
|---|---|---|
| Home (01, 02 calculator) | `#/home` | Profit / Sales / Expenses and Today / 1 Week / 1 Month tween the graph (dummy data). Top-bar calculator button opens the calculator (works from the keyboard: digits, + − * / %, Enter, Backspace, Delete/C, Esc); Create Order → New Order |
| New Order (02–05) | sidebar **New Order** or Ctrl+N → `#/newbill` (a 1120×920 pop-up over the page you came from; Esc / × closes) | 03h empty cart (footer: Scan items, Quick bill, disabled Go to checkout) → **+** on tiles (stepper grows out; options 03a / weight 03b) → cart summary pill morphs into Bill items 03m → Go to checkout 03c (cash 03d, split 03e, UPI QR 04) → Received → Bill paid 04b → print 04c → New order. Scan items → scanner 03f1/03f/03f2/03g. Quick bill → 03i/03j/03k/03l. Shift+D fills the demo cart. |
| Orders · Online (05–05e) | sidebar **Orders** → `#/orders` (Online tab, default) | 05 list (chips filter) → click a row → Order details 05b (stepper / Update status, synced with the row; Change → assign partner). Tick rows → bulk bar 05c → Assign delivery partner 05d → Assign and notify → Orders dispatched 05e (rows become On the way); Mark as dispatched updates rows directly |
| Orders · Offline (06–06f) | **Offline** tab on `#/orders` | 06 list (filter chips work) → click a row → Order details 06b → Print invoice → Print bill 06c (Cancel/Esc back, Save and print closes). Tick rows → bulk bar 06d → Download receipt → snack bar 06e, or Cancel order → Cancel bills pop-up 06f (Keep bills / Cancel & refund marks rows Cancelled) |
| Add product (09–13) | sidebar **Products** → `#/products` | Add product → steps Basic, Discounts (bulk/regular), Variants (3a → 3a2 → 3 → 3b/3c/3d), Stock (4–4g), More details (5), Feature on BUY (6) → Save product → Create purchase order sheet 6a (Skip / Create) → PO created 6b → "Product added" toast 7 |

## Layout
`Stage` (src/nav.tsx) fills the browser window and scales with it: the 1440-wide layout always spans the window
width, so text, buttons and cards grow on bigger screens (the canvas is never shorter than 800 logical px; long
lists scroll). Pop-ups (`FrameBox`) stay centred and shrink if a short window would cut them off.
At 1440 × 1024 the scale is 1 and the screens line up with the Figma frames.

## Structure
- `src/components/` — Sidebar, TopBar (shared page header, owns the calculator), CalculatorPopover; `ui/` Button, Kbd, PopupFooter, Overlay, Toast
- `src/screens/home`, `src/screens/newbill` (+ `checkout/`), `src/screens/orders` (shared table in `OrdersViews`, `OnlineOrders`/`OfflineOrders`; `online/` and `details/` pop-ups, details reuse checkout's PrintBillBody), `src/screens/products` (+ `addproduct/`)
- `public/figma/` — assets downloaded from Figma (`node scripts/localize.mjs <file>`)
- `comparisons/index.html` — Figma vs prototype side by side
- Dev-only: `src/screens/newbill/checkout/preview.html` + `CheckoutPreview.tsx` (opens checkout states directly)
- `BUILD_NOTES.md` — conventions used while building

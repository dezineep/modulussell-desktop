> **Note (18 Dec 2026):** `docs/` (01–04) is newer and wins where this file disagrees. In particular: customer dues ARE now designed (customer flow only), first-layer pop-up buttons are 16/32 · 16px, and spacing must use 4/8/16/24/32 tokens.

# Sell desktop prototype — instructions for AI agents (Gemini / Antigravity)

Read this whole file before you change anything. It explains what this project is, what is already built, how the
code is organised, and the rules the owner expects on every task. `BUILD_NOTES.md` and `README.md` in this folder add
history and detail; where they disagree with this file, this file wins (it is newer).

---

## 1. What this project is

A **clickable React prototype of the Sell desktop web app** (a billing / store app for small Indian shops).
Every screen is rebuilt from the Figma file **`FBuShw2V6BDtlsMePanuS7`** ("Sell – Development", page
"Sell Web App Version", root section `3150:27696`).

**Your main job on future tasks: the owner will give you Figma links (node ids such as `3160-30230`). Build each one
as an exact copy of the design — same layout, spacing, sizes, colours, text, icons, images and motion — and make it
work (clicks, typing, keyboard shortcuts, pop-ups, toasts).** Do not "improve", restyle, re-word or simplify the
design. If something in Figma looks odd, copy it anyway and mention it in your report.

---

## 2. Where it is and how to run it

The React app lives at **`D:\Download\Sell App Project\sell-desktop-prototype`** (this file is in its root).
Run every command from that folder. The parent folder `D:\Download\Sell App Project` holds other project files —
don't build the app anywhere else.

```
npm install
npm run dev          # http://localhost:5560  (strict port)
npm run build        # tsc -b && vite build — must pass before you finish
```

Stack: **Vite 5 · React 18 · TypeScript · Tailwind CSS v4** (`@tailwindcss/vite`). No other runtime libraries.
**Do not add dependencies** (no framer-motion, no router, no UI kit, no icon packs) unless the owner asks.

---

## 3. What is built so far (as of 2 Dec 2026)

| Route | Figma | What works |
|---|---|---|
| `#/home` | 01, 02 | KPI row, earnings graph (live SVG, tweens between Profit/Sales/Expenses × Today/1 Week/1 Month), recent orders, calculator popover from the top bar |
| `#/newbill` | 02–05 | **New Order pop-up over the current page** (Ctrl+N anywhere). Product tiles with + → stepper, options/weight pop-ups, cart pill ⇄ Bill items sheet morph, scanner, quick bill, full-page Checkout (cash / split / UPI QR), Bill paid, Print bill |
| `#/orders` | 05–05e, 06–06f | Online + Offline tabs, filter chips, table, row → details pop-up, bulk selection bar, assign delivery partner, print / download receipt, cancel bills |
| `#/products` | 07–13 | Products grid/list, Add product (Basic, Discounts, Variants, Stock, More details, Feature on BUY), purchase-order sheet, "Product added" toast |
| `#/customers` | 18, 18b, 18c | List + customer details |
| `#/reports` | 20 | Report cards (bars, donut, ranked lists, tables) |
| `#/expenses` | 19–19m | Summary + trend, table, "Where the money went" donut, Add expense (category picker → 12 forms) |
| `#/buystore` | 09 (3159:29303) | BUY Store first-time page with an animated 6 s illustration loop (CSS keyframes), phone preview, sticky CTA → **Create store** pop-up (3513:64189) |
| `#/offers` | 13 (3160:30230) | Offers list: search, type chips, on/off toggles, keyboard. **Create / Edit offer (14–14g) not built** — those actions show a "not in the prototype yet" toast |
| `#/delivery`, `#/help` | — | Placeholder page (`screens/placeholder/Placeholder.tsx`) |

When you build a new route: add it to `Route` in `src/nav.tsx`, to `LOAD` and `SCREENS` in `src/App.tsx` (lazy
import), and **remove its entry from `Placeholder.tsx`**.

---

## 4. Folder map

```
src/
  App.tsx                 routes (hash), lazy screens, preloading, Ctrl+N → New Order
  nav.tsx                 Route type, useNav().go(), useAddIntent, Stage, FrameBox, StagePortal, useStage
  index.css               global font + ALL shared animation classes (fade-in, pop-in, pop-out, row-in, press …)
  components/
    Sidebar.tsx           <Sidebar /> — no props, active tab from route, collapsible (rail)
    sidebarState.ts       collapsed state + CSS var --content-left (290px expanded / 104px collapsed)
    TopBar.tsx            page header for EVERY page (title, subtitle, onBack, search, calculator, right …)
    CalculatorPopover.tsx owned by TopBar
    ui/
      Button.tsx          PG/Button: variant primary|secondary|danger, size lg (51px) | md (41px), icon, fill, disabled
      Kbd.tsx             key cap + KbdHint, KBD_ENTER icon
      PopupFooter.tsx     divider + keyboard hints left + actions right (house pop-up footer)
      Overlay.tsx         60% black dim behind pop-ups
      Toast.tsx           PG/Toast (auto-dismiss 3 s)
      TabSwitcher.tsx     the only 2–3 option switcher (sliding white pill)
      SlidingPill.tsx     useSlidingPill + <SlidingPill> for any other sliding selection highlight
      RangeSwitch.tsx     "Today · 1 Week · 1 Month"
      useExit.ts          play exit animation, then close
  screens/<area>/...      one folder per sidebar area; data.ts = typed dummy data; parts.tsx = local components
public/figma/             every image / SVG downloaded from Figma (referenced as /figma/<name>)
scripts/localize.mjs      downloads Figma MCP asset URLs into public/figma and rewrites them
```

---

## 5. Layout system (most important technical rule)

The owner's rule: **the prototype must fill any browser window and scale with it.**

- Every page renders inside `<Stage height={figmaFrameHeight}>` (1024 default; most pages use 1032).
  `Stage` scales the 1440-wide Figma layout to the window width: `scale = min(vw / 1440, vh / 800)`. The logical
  canvas is ≥ 1440 wide and ≥ 800 tall. At exactly 1440 × 1024 the scale is 1 and the page **must match Figma
  pixel-for-pixel**.
- Because the canvas can be **shorter** than the Figma frame, page content must be fluid and scroll:
  - Page shell (copy this exactly):
    ```tsx
    <Stage height={1032}>
      <Sidebar />
      <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[20px] pt-[12px] pb-[24px]">
        <TopBar title="…" subtitle="…" />
        …
      </main>
    </Stage>
    ```
  - Anchor to edges (`left/right/top/bottom`), never fixed page widths. Long content (tables, grids, lists) goes in
    `flex-1 min-h-0 overflow-y-auto no-scrollbar`.
  - Important CTAs must never be cut off on a short window — make them `sticky bottom-0` (see `BuyStore.tsx`).
  - Always use `left-[var(--content-left,290px)]`, never a hard-coded `left-[290px]` (the sidebar collapses).
- **Pop-ups** are positioned in Figma frame coordinates and rendered like this:
  ```tsx
  <StagePortal>
    <div className="absolute inset-0">
      <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
      <FrameBox>
        <div style={{ left: 240, top: 220, width: 960 }}
          className={`absolute bg-white flex flex-col gap-[24px] p-[28px] rounded-[28px] ${closing ? 'pop-out' : 'pop-in'}`}>
          …header (title + CloseButton)… body … <PopupFooter … />
        </div>
      </FrameBox>
    </div>
  </StagePortal>
  ```
  `FrameBox` keeps pop-ups centred and shrinks them automatically on short windows. Take `left / top / width` from
  the Figma frame (metadata x/y/w). For a simple pop-up use the ready shell `Popup` in
  `screens/products/addproduct/parts/popup.tsx`.
- **Toasts**: bottom-left, `absolute bottom-[24px] left-[var(--content-left,290px)] z-[60]` (same transition classes
  as `<main>`). Use `components/ui/Toast.tsx`.
- Test at **1440 × 1024** (must match Figma), a laptop window like **1440 × 730 / 1868 × 970** (nothing cut off) and a
  wide one like **2560 × 1300**.

---

## 6. Design-copy workflow (do this for every Figma link)

1. **Look first.** Get a screenshot of the Figma node and its metadata (child node ids, x/y/w/h). Big frames: fetch
   the design code for the sub-blocks (Content, table, pop-up, footer) separately.
   - If you have the **Figma MCP** (`get_design_context`, `get_metadata`, `get_screenshot`, `get_motion_context`),
     use it. Its React + Tailwind output uses exact arbitrary values (`text-[14px]`, `gap-[12px]`, `#261f8e`) —
     that is why this project uses Tailwind. Keep those exact values.
   - Without the MCP, use Figma Dev Mode (inspect panel + exports) and copy the exact numbers.
2. **Assets.** Every icon / image comes from Figma, saved in `public/figma/` and used at the exact position and size.
   - With the MCP: paste its code with the full `https://www.figma.com/api/mcp/asset/...` URLs, then run
     `node scripts/localize.mjs src/screens/<file>.tsx` — it downloads them and rewrites the URLs to `/figma/...`.
     Never leave temporary Figma URLs in code.
   - Before downloading, check `public/figma/` and existing `assets.ts` / `IMG` / `ICON` maps — many icons
     already exist (e.g. `screens/orders/assets.ts` `ICON.kUp / kDown / kEnter / chevron`).
   - Give new hand-exported files readable names with a screen prefix (`buy-logo-a.svg`, `offer-truck.svg`).
   - **Never** use the screenshot as an image in the page. **Never** draw icons with text characters (✓ × ← → ▾) or
     emoji, and never use an outside icon library. Raster previews (e.g. a phone mock-up) may be exported as a 2× PNG.
3. **Translate, don't paste blindly.** Remove Figma noise: `data-node-id`, `data-name`, `content-stretch`,
   `[word-break:break-word]`, fake font classes like `font-['Plus_Jakarta_Sans:Medium']` (use `font-medium` etc.),
   redundant wrappers around a single `<img>`. Turn absolute frame wrappers into the layout system above.
4. **Reuse before you build** (section 7). Replace raw markup with existing components.
5. **Make it interactive.** Buttons click, inputs type, chips filter, toggles toggle, rows open, Esc closes,
   keyboard hints shown in a footer actually work. If the next screen isn't designed yet, show a toast
   ("This screen isn't in the prototype yet") instead of inventing a design.
6. **Motion** (section 9).
7. **Verify** in the browser at 1440 × 1024 against the Figma screenshot: positions, sizes, colours, text, every
   asset. Then check a short window. No console errors. `npm run build` passes.
8. **Report** what you built, which shared components you reused or changed, and what is not done.

---

## 7. Reuse these — never rebuild them

| Need | Use |
|---|---|
| Page header | `components/TopBar` |
| Sidebar | `components/Sidebar` (no props) |
| Buttons | `components/ui/Button` (`size="md"` inside pages, `lg` in pop-up footers) |
| Pop-up shell | `StagePortal` + `Overlay` + `FrameBox` + `useExit`, or `Popup` from `products/addproduct/parts/popup` |
| Pop-up close (×) | `CloseButton` from `products/addproduct/parts/popup` |
| Pop-up footer | `components/ui/PopupFooter` (+ `KBD_ENTER` from `ui/Kbd`) |
| Toast | `components/ui/Toast` |
| 2–3 option switch | `components/ui/TabSwitcher` |
| Sliding highlight | `useSlidingPill` / `SlidingPill` |
| Today / 1 Week / 1 Month | `components/ui/RangeSwitch` |
| Data tables | `screens/orders/OrdersViews`: `OrdersTable` (`Column<T>[]` config), `FiltersRow` (chips + right slot), `TableFooter` (`noun`, `total`, `keys`, `all` = no pagination), `TwoLine`, `AmountCell`, `StatusPill`, `BulkBar`; `useSelection` for checkboxes |
| Form fields | `screens/products/addproduct/parts/fields`: `FieldLabel` (required / optional), `TextField` (prefix / suffix), `SelectField`, `Checkbox`, `Chip`, `Segmented`, `UnitSwitch` |
| Toggle, radio, choice chips | `screens/products/addproduct/stock/parts`: `Toggle`, `Radio`, `ChoiceChip` |
| Report cards / charts | `screens/reports/cards`: `Card`, `Donut`, `LegendItem`, `MiniStats`, `StackBars`, `ProgressRow`, `RankedList`, `FlatTable` … |
| Sidebar "+" (add) | `useAddIntent('<route>', openAddFlow)` from `nav.tsx` |
| Navigation | `useNav().go('<route>')` |

Good examples to copy patterns from: `screens/offers/Offers.tsx` (list page), `screens/expenses/Expenses.tsx`
(page + pop-up + toast), `screens/buystore/CreateStore.tsx` (form pop-up), `screens/buystore/buystore.css`
(Figma motion in CSS).

If a shared component can't express the design, **extend it with an optional prop** (keep old callers working —
e.g. `TableFooter` got `all?`) instead of copying it. Keep new shared pieces generic and put them in
`components/ui/` (app-wide) or the area's `parts.tsx`.

---

## 8. Code quality rules (the owner checks these)

- **No copy-pasted blocks.** Anything used twice becomes a component with props. Repeated content (rows, tiles,
  chips, features) is a typed array in `data.ts` or a `const` rendered with `.map()`.
- Strict TypeScript, no `any`. Small local helpers (`const Text = …`) are fine.
- One screen = one folder in `src/screens/`. Screens are lazy-loaded; secondary pop-ups inside a screen are also
  `lazy()` + `<Suspense fallback={null}>` when they are big.
- Keyboard handlers: one `useEffect` with a `ref` holding the latest state (see `Offers.tsx`), ignore keys while
  typing in an input, pop-ups listen in the **capture phase** and `stopPropagation()` for Esc / Ctrl+Enter so the
  page behind doesn't react.
- Clean up timers, listeners and object URLs.
- Don't touch unrelated files; don't reformat code you didn't change.
- Comment the top of each new file with the Figma frame name / node id and what the screen does.

---

## 9. Motion — every interaction must feel smooth

No animation library. Use the classes in `src/index.css` and CSS keyframes:

- Open pop-up: `pop-in`; close: `useExit` → `pop-out` (card) + `fade-out` (overlay).
- Content changes (filter, tab, new value): `fade-in` with a `key` so it replays; list rows: `row-in` with staggered
  `animationDelay`; tab bodies: `tab-in`, `stagger`.
- Pressable things: `press` class; hover/colour changes: `transition-colors duration-200`.
- Selection switches: `TabSwitcher` / `useSlidingPill` (never a jump).
- Charts: `chart-draw`, `bar-grow`, `bar-fill`, `donut-in`.
- When Figma has prototype motion (Smart Animate / keyframes), reproduce it with CSS `@keyframes` using the Figma
  timings and easing (see `buystore.css`). Put screen-specific keyframes in a CSS file next to the screen.
- Respect `prefers-reduced-motion` for looping animations.

---

## 10. Visual & product rules

- Font **Plus Jakarta Sans** (global). Weights: Regular / Medium / Semibold — **never bold "marketing" type**.
- Primary navy **#261F8E**; lavender surfaces (e.g. `rgba(38,31,142,0.05–0.1)`, `#e7e6f1`); borders `#E4E4E4`;
  grey text `#8B8B8B` / `#777`; danger `#F20004`. BUY Store / Delivery use the maroon BUY tone (`#A52226`).
- Calm, flat, utilitarian look: no gradients on buttons, no colourful stickers, no AI-looking decoration.
- Pop-up footer pattern: divider on top, keyboard hints on the left (Esc …, Ctrl ↵ …), buttons on the right
  (secondary outline + primary). Buttons 51 px tall.
- Required field = red `*` after the label; optional = grey "(Optional)".
- Toasts: bottom-left, white PG/Toast with close icon only.
- **Never add** customer dues / credit / ledger / "Pay later" / credit limit — the feature isn't launched.
- Payments: Razorpay is only for online BUY orders and is just a "Connect Razorpay" link into Razorpay's own portal
  (no native KYC/settlement screens). The counter uses cash and the shop's own UPI QR. COD is cash or the delivery
  partner's own UPI — never "pay to store UPI".
- Copy text exactly from Figma (₹ symbol, Indian number formatting `en-IN`, "·" separators).

---

## 11. Definition of done (check every item)

- [ ] Matches the Figma screenshot at 1440 × 1024: layout, spacing, sizes, colours, text, icons, images.
- [ ] Every asset is a local file in `public/figma/`, correct size and position; no Figma URLs in code.
- [ ] Fills a wide window; nothing important is cut off on a short one (≈ 1440 × 730); pop-ups fit.
- [ ] Shared components reused; no duplicated blocks; repeated data uses `.map()`.
- [ ] All visible controls and shown keyboard shortcuts work; Esc closes pop-ups.
- [ ] Opening, closing, switching and adding are animated.
- [ ] Route wired in `nav.tsx` + `App.tsx`, placeholder entry removed, sidebar "+" hooked if the page has an add flow.
- [ ] No console errors; `npm run build` passes.
- [ ] Report lists what was built, what shared code changed, and what is not built yet.

When something is unclear (missing state, no design for the next step, conflicting Figma frames), **ask the owner**
instead of guessing — or build only what is designed and say what is missing.

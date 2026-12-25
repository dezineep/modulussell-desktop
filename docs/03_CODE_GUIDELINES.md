# 03 · Code guidelines (clean code for the Sell prototype)

Stack: **Vite + React 18 + TypeScript + Tailwind v4**. Dev server: `npm run dev` on **port 5560**
(`.claude/launch.json` config `sell-desktop`). Build check: `npm run build` (`tsc -b && vite build`). It passes today.

This file says **how** to write code here. `02_FIGMA_VS_REACT_GAPS.md` says **what** to build.

---

## 0. Current state (audit, 18 Dec 2026)

The code works and builds. It has no `any`, no TODOs, and no `console.*`. But the earlier AI (Gemini) copied Figma
pixel values straight into classes, so:
- Colours and text sizes have names since 25 Dec 2026 (`src/tokens.css`, §2). `npm run tokens` must find nothing.
- There are **869 off-scale spacings** (12, 6, 10, 2, 20, 14, 28…) and 335 fractional px values.
- There are 22 font sizes and 48 border radii.
- **Primitives are duplicated:**

  | Primitive | Copies |
  |---|---|
  | Checkbox | 3 (+1) |
  | Radio | 4 |
  | Modal shell | 5 |
  | Toggle, FiltersRow, TableFooter, Stepper, Segmented, Chip, CloseButton, KbdHint | 2 each |
  | AddStockPopup | 2 |
  | Calculator engine | 2 (one uses `Function()` eval) |

- **Dead code:** `tsconfig.json` has `noUnusedLocals`, so the build fails on unused code. Remaining known items:
  - vendor picker code in Add product
- **The folder is not a git repo.** Nothing records what changed.

**Fix the foundation step by step while building features. Do not do a big-bang rewrite.**

---

## 1. First steps for a new developer

1. **`git init`, then commit the current state** as the baseline. Commit small and often after that.
2. Add **ESLint + Prettier** (the code already has `eslint-disable` comments, but no config).
   One formatting style for all files.
3. Learn the **colour and text names** (§2) and add the **shared primitives** (§3) before building new screens.
4. Delete the dead code listed above.

---

## 2. Design tokens (Tailwind v4 `@theme`)

All colours and text sizes live in **`src/tokens.css`**, with the same names as the Figma variables. Three levels; use the
highest one that fits:

| Level | What it says | Examples |
|---|---|---|
| 3 · Part | the colour of a shared component | `bg-button-primary`, `border-input-border`, `text-badge-amber-label` |
| 2 · Role | what the colour is for | `text-primary`, `text-muted`, `bg-surface`, `bg-brand-soft`, `border-default`, `text-danger` |
| 1 · Base | only which colour it is | `bg-primary-600`, `text-neutral-700` |

- Main colours: `brand` (Sell navy), `danger`, `success`, `warning`, `buy`. They work with `text-`, `bg-` and `border-`.
- See-through: `bg-brand/10`. In a style or SVG: `'var(--color-brand)'`, `'var(--border-color-default)'`.
- Base steps 25, 50, 100 … 950 are the main ones. The steps between (`neutral-330`) are older shades that some screens
  still have; do not use them in new work.
- Text sizes: `text-caption` 10, `text-body-small` 12, `text-body-medium` 14, `text-body-large` 16, `text-heading-h3` 18,
  `text-heading-h2` 20, `text-heading-h1` 24, `text-display` 32. They set only the size, never the line height.
- When two classes set the same colour on one element, Tailwind picks the winner by name, not by order. A colour that must
  win needs `!` (`border-danger!`).
- A dark theme would change only level 2. Pictures, printed bills, labels and QR codes keep their own colours.

**Rules**
- **Spacing only 4 / 8 / 16 / 24 / 32 / 40 / 48** (`gap-1, 2, 4, 6, 8, 10, 12`). No 2, 6, 10, 12, 20, 28.
  If Figma shows an off-scale value, round it to the scale and tell the designer.
- **No new hex literals or `text-[14px]`.** `npm run tokens` lists them. Need a colour that has no name? Add it to `src/tokens.css` and to Figma.
- Font sizes: 12 / 14 / 16 / 20 / 24 / 32. Weight **Medium (500)** by default, Regular for body values.
  No bold. Drop the unused 300 / 700 weights from `index.html`.
- Radii: card 16, modal 28, pill 999. Inputs follow the Figma value (r20 on house inputs).
- When you touch a file for a feature, convert that file's spacing values.

---

## 3. Shared primitives (one of each)

Create them in `src/components/ui/` and delete the feature-local copies:

**Built 18 Dec:** `Button` (lg / md, primary / secondary / danger #E20013), `Checkbox` (off / on / mixed, Figma 5337:117229), `FilterChips` (Figma 3948:88673), `BulkBar` (selection bar, Figma 5337:117854), `Toggle` + `BuyToggle`, `ViewSwitch` (List / Grid), `TabSwitcher`, `Field` (`TextField`, `SelectField`, `UnitField`, `InlineInput`), one bin icon `/icons/trash.svg`. Old local names (PopBtn, SmallButton, stock `Toggle`, `parts/ui` BuyToggle, `parts/fields` inputs) now only forward to these. Still raw on purpose: in-table cells, scanner and big quantity inputs, delivery fee tiers, the hidden date picker and the g/kg and ₹/% unit switches.

| Primitive | Notes |
|---|---|
| `Button` | variants `primary` (navy), `secondary` (navy 1px outline), `danger` (red). Sizes: **`lg` = 16/32 · 16px** (first-layer pop-up / page), **`md` = 10/20 · 14px** (pop-up over a pop-up only). |
| `Modal` | overlay black 60% + white r28 panel, padding 24, Esc to close, focus trap, `pop-in/out` motion. Props: `width`, `layer` (1 or 2: sets button size), `onClose`. One implementation replaces the 5 copies. |
| `ModalHeader` / `ModalFooter` | title + close; footer with Kbd hints left and an 8px-gap actions group right. |
| `Checkbox` | the house checkbox (off: grey border; on: navy fill + white tick, `check-in` motion), plus an `indeterminate` dash for "some selected". |
| `Radio` | off: 1px #878787 ring; on: 1.5px navy ring + navy dot. |
| `Toggle` | one switch. |
| `ChoiceChip` | selected: lavender (`navy-10`) fill, no stroke, navy text; unselected: white + `line` border. Used by payment chips, quick amounts, tags, reasons. |
| `TabSwitcher` / `Segmented` | the existing animated `ui/TabSwitcher` + `useSlidingPill`. Use these for every 2–3 option switch. |
| `Expand` | every row or card that opens and closes. |
| `PersonList`, `PersonRow`, `Avatar` | any list of people; the bin on the right is `DeleteIconButton`. |
| `TextField`, `SelectField`, `FieldLabel` | `size="sm"` (46px, r14, thin border) for rows of several fields, e.g. Product details (was Quick Facts) and Other units; required = red `*` after the label; optional = grey "(optional)". |
| `DottedDivider` | 1px, #E4E4E4, dash 8/8. Never solid row borders. |
| `Table`, `FiltersRow`, `TableFooter` (+ `Pagination`, 20 rows) | promote from `orders/OrdersViews.tsx`. |
| `Stepper` | qty − / + with Hugeicons. |
| `Kbd`, `KbdHint` | the existing `ui/Kbd`. Delete the copy in `addproduct/parts/ui`. |
| `Toast` | the existing `ui/Toast` (bottom-left). |
| `Icon` | `<Icon name="location-01" />` reading from `public/icons/<name>.svg`. |

Feature folders may hold **feature components** only. They must not export app-wide primitives.
Don't import `products/addproduct/parts/popup` from other features.

---

## 4. Structure and size

- One screen per folder in `src/screens/<area>/`, with an entry file plus `parts/`, `data.ts` and `state.ts` as needed.
- **Keep files under about 300 lines.** Split `ProductViews.tsx` (680), `VariantsPopups.tsx` (662), `VariantsTab.tsx`
  (536), `StockAndBarcodePopups.tsx` (509), `Products.tsx` (439, 14 `useState`), `StockTab.tsx` and `Sidebar.tsx`.
- Too many `useState` hooks in one component means you need a `useReducer` or a small state hook (`useCart`,
  `useAddProductForm`).
- Mock data lives in `data.ts` files, typed. Don't build objects inline in click handlers.
- Routes: add to the `Route` union in `src/nav.tsx` and lazy-load in `src/App.tsx`. Use `useAddIntent(area)`
  for sidebar "+ Add …" actions.
- **Layout system (keep):**
  - `Stage` scales a 1440×800 artboard by `min(vw/1440, vh/800)`.
  - Pages fill the window: fluid, anchored left/right, scroll on short screens.
  - Pop-ups go inside `FrameBox` / `StagePortal`.
  - `--content-left` follows the sidebar's collapsed state.
- **One `<Sidebar />` with no props.** The active item uses the filled nav SVG as an `<img>` (never a CSS mask).

---

## 5. Code rules

- TypeScript strict. **No `any`**, no `as unknown as`. Type props with an interface.
- **No `eval` / `Function()`.** Use one calculator engine (`lib/calc.ts`) for the TopBar calculator and Quick bill.
- Keyboard: one `useKeys` hook (capture phase). Show every shortcut as a Kbd hint. Esc closes the top layer only.
- Accessibility:
  - Buttons are `<button>`; links that do nothing are not `<a>`.
  - Focus is visible.
  - Modals trap focus and return it to the opener on close.
  - Icon-only buttons have an `aria-label`.
- Motion: use the existing classes (`pop-in`, `fade-in`, `stepper-in`, `tab-in`, `row-in`, `check-in`…). Respect
  `prefers-reduced-motion`. Every switch, add and open should animate smoothly.
- Text and money:
  - Use `₹` with Indian grouping: `new Intl.NumberFormat('en-IN')`, giving ₹4,86,250.
  - Labels: "Online (BUY)", "Offline (Counter)", "Free access", "Upgrade".
- **Product rules in code:**
  - Razorpay only (no Cashfree).
  - **UPI ID only, never bank account numbers.**
  - No "Confirm payment" on online orders.
  - "Mark received · ₹X" button (no slider) for counter UPI.
  - No Call button.
  - No desktop-only features.
- Inline `style={{}}` only for computed geometry and animation values, never for colours or spacing.
- Each screen file starts with a one-line comment giving its **Figma frame code + node id**, e.g.
  `// 18a · Add new customer · Figma 5496:126171`.
- Remove unused imports, components, CSS and assets in the same change.

---

## 6. Assets and icons

- **Icons are Hugeicons only**, exported as SVG from the Figma `pg-icon/*` components. No icon packages,
  emoji or text glyphs (e.g. `PrintBarcodeModal.tsx:236` renders "×" as text and should use the close icon).
- Name the files: `public/icons/<hugeicon-name>.svg` (e.g. `location-01.svg`, `rupee-add.svg`).
  The current `public/figma/` has 751 UUID-named files (24 MB); rename the ones you touch and delete unused ones.
- Images (product photos, illustrations) go in `public/img/<area>/<name>.webp|svg`.
- `scripts/localize.mjs` downloads Figma MCP asset URLs. After running it, rename the assets.

---

## 7. Building a screen from Figma (with Claude)

1. Open the frame (node id from `02_FIGMA_VS_REACT_GAPS.md`) with the Figma MCP (`get_design_context`, `get_screenshot`).
2. Map every part to an existing primitive (§3). **Never paste the generated JSX as is:** it is full of absolute
   positions, hex values and px values. Rebuild it with tokens and primitives.
3. Match the screenshot visually: spacing on the scale, house components, same text.
4. Wire the clicks, keyboard and motion, and link the next and previous screens.
5. Run `npm run build` (it must pass), then open the screen at `http://localhost:5560/#/<route>` and compare with Figma.
6. Update `02_FIGMA_VS_REACT_GAPS.md` (mark it DONE) and commit.

## 8. Definition of done
- Matches the Figma frame (text, layout, states, motion). Any spacing rounding is noted.
- Uses tokens and shared primitives. Adds no hex or off-scale values.
- Keyboard works; Esc and focus behave.
- `npm run build` passes and the console has no errors.
- Dead code removed; the gaps doc is updated; committed.

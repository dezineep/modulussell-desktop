# 04 · Working in Figma with Claude

How to design the next Sell changes in Figma using Claude (Figma MCP / `use_figma`). Read `01_SELL_CONTEXT.md` first:
the design rules there apply to every Figma edit.

---

## 1. The file

| What | Value |
|---|---|
| File | **Sell - Deveopment**, key **`FBuShw2V6BDtlsMePanuS7`** |
| URL | `https://www.figma.com/design/FBuShw2V6BDtlsMePanuS7/Sell---Deveopment` |
| Desktop page | **"Sell Web App Version"** (page id `3071:41171`) |
| Mobile page | **"SELL App DEV"** (page id `0:1`) |
| Design system page | **"Design System for Sell"** (`2647:18150`): tokens, `Sell/` text styles, components |
| Hugeicons library | separate file **`FbtSKaf7JM0XnMNRPbjlj5`** (2,640 free stroke icons) |
| Icons board (desktop) | **"Icons · Hugeicons"** board, `pg-icon/*` components (mobile board `2226:5500`) |

A link's `node-id=5316-121414` means node **`5316:121414`** (dash → colon).

### Desktop page structure
Root section **`3150:27696`** ("Sell Web · Desktop v3"). Ignore anything named **"superseded"** (e.g. `3118:19666`).
Each flow is a nested section; screens run left → right in flow order with 80px gaps.
**New screens go into the matching section** (append at the right end, widen the section).

| Section | Id | Frames (prefix) |
|---|---|---|
| 01 Home | `3465:62412` | 01, 02 Calculator, 01a Switch store, 01b Switching |
| 02 New bill · Pick items | `3465:62413` | 03, list view, 03h empty, 03a options, 03b qty, 03m cart, 03m/n/o variants, 03p search, 03v add by amount, 03x clear bill |
| 03 Scanner | `3465:62414` | 03f, 03f1, 03f2, 03f-grid, 03g new product, 03g2 loose weight |
| 04 Quick bill | `3465:62415` | 03i, 03j keypad, 03k dropdown, 03l UPI QR, 03i2 cash |
| 05 Checkout | `3465:62416` | 03c, 03d cash, 03d-1 notes, 03d2 card, 03e split, 04 UPI QR, 04b paid, 04c print, 03q charges, 03r discount, 03s delivery, 03t hold toast, 03u on hold, 03v/03w |
| 06 Orders · Online | `3465:62417` | 05–05e |
| 07 Orders · Offline | `3465:62418` | 06–06l |
| 09 Products | `3465:62420` | 07, 07b, 07c grid, 07e barcode, 07f/07k add stock, 07m/n filter, 07o BUY, 07p empty, 07q selected, 07r stock overview, 07s/t/u |
| 10–13 Add product | `3465:62421` … `3465:62424` | 1z first time, 1–1h basic, 2–2f discounts, 3–3h2 variants, 4–4h stock, 5 more details, 6 BUY, 7 success |
| 14 BUY Store & Delivery | `3465:62425` | 09, 09a–d create store, 10, 11, 12 delivery zone |
| 15 Offers | `3465:62426` | 13 list, 14 create, 14b–14g |
| 16 Customers | `3465:62427` | 18 list, 18a–18a4 add customer, 18b–18g details / dues / record payment / credit settings |
| 17/18 Expenses | `3465:62428`, `3465:62429` | 19, 19a picker, 19b–19l categories, 19m stock purchase, 19n employee, 19o |
| 19 Reports | `3465:62430` | 20, 20b Sales, 20c Products, 20d Profit |
| 20 Settings | `3465:62431` | 15 store info, 16 team, 17 payments, 18 settings, 18a–18h |
| 22 Subscription | `3626:72184` | 22a–22j, 01b plans pop-ups |
| 23 Notifications | `3852:83716` | N1–N3 |

Frame names start with their code, e.g. "03x · New bill · Clear bill (pop-up)". Keep that naming.

---

## 2. Rules for every Figma change

1. **Desktop must match mobile.** Before designing a desktop screen, find the mobile screen for the same job and
   reuse its components, text and illustration. Only the layout changes.
2. **Clone the closest house screen** for the job (bill → receipt, list → Products table, form → Add New Stock,
   pop-up → an existing modal shell). Don't draw from scratch.
3. **Hide, don't delete.** Old layers/frames get `visible = false`.
4. **Never edit main components in bulk passes.** Override on instances. Skip any frame that contains COMPONENT /
   COMPONENT_SET nodes or whose name contains "Kit" / "components".
5. **Never change sizes the owner set by hand.**
6. Spacing **4/8/16/24/32** only. Modal: white, r28, padding 24, overlay black 60%.
7. Buttons: first-layer pop-up **16/32 · 16px**; pop-up over a pop-up **10/20 · 14px**; 8px gap; destructive = red.
   Change button labels with `setProperties({'Label#2228:0': '…'})`, not by editing the text node.
8. Dividers: clone `2499:15827` (dotted #E4E4E4, dash 8/8).
9. Icons: Hugeicons only. To add a missing one, copy from file `FbtSKaf7JM0XnMNRPbjlj5` (see §4).
10. **Prototype-link** new screens: buttons → next frame, Close/Cancel → back.
11. Labels: "Offline (Counter)", "Online (BUY)". BUY red only for accents.
12. **Tell the owner** when generation tools that use Figma AI credits are run.
13. Save a version (`save_file_version`) before any bulk edit.

---

## 3. `use_figma` tips that save time

- Load the **figma-use** skill before any `use_figma` call; add **figma-generate-design** for visible changes.
- Create one session (`create_session` with the file key) and pass its `sessionId` to every call.
- Every call starts on the first page. Switch first:
  ```js
  const page = figma.root.children.find(p => p.name === 'Sell Web App Version');
  await figma.setCurrentPageAsync(page);
  ```
- **Scope searches** to one section (`await figma.getNodeByIdAsync('3465:62413')`, then `.findAll`).
  A page-wide `findAll` over thousands of instances can fail with "Unknown error".
- **Load fonts before any text change**: collect `getRangeAllFontNames(0, n.characters.length)` for every text you
  touch and `await figma.loadFontAsync(...)` each one. The font is Plus Jakarta Sans.
- A script that throws **rolls back completely**, so fix and re-run.
- Colours are 0–1 (`#261F8E` = `{r:0.149, g:0.122, b:0.557}`). Fills are read-only arrays: clone, edit, reassign.
- `resize()` resets sizing to FIXED, so call it before setting `layoutSizingHorizontal = 'FILL' | 'HUG'`.
- Set `FILL` / `HUG` only after the node is appended to an auto-layout parent.
- Variable-bound paints with opacity render solid; use unbound paints for tints.
- Return every created/changed node id so the next call can use it.
- If a node id from a link is "not found", the owner's edit may not have synced yet: ask them to resend later.
- Take **one screenshot** after building and one after a fix (`get_screenshot`), not after every small step.

---

## 4. Recipes

### Add a Hugeicons icon as a component
1. In the Hugeicons file, find the icon and `exportAsync({format:'SVG_STRING'})` it (or get the SVG another way).
2. In the Sell file: `const n = figma.createNodeFromSvg(svg)`, create a `figma.createComponent()` 24×24, move the
   **VECTOR children** into it (keep them as stroked vectors, set constraints to SCALE), name it `pg-icon/<name>`,
   put it on the Icons board.
3. **Don't** run `outlineStroke` and delete the original: that leaves the component empty.
4. Colour icons by overriding both strokes and fills (some icons use fills).

### Make a new pop-up screen
1. Duplicate the nearest existing pop-up frame **inside the same section**, rename with the next code.
2. Edit the modal content; keep the overlay, modal shell, header and footer.
3. Check the overlay count: one overlay = 16/32 buttons, two overlays = 10/20 buttons.
4. Link the opener button to it, and Close/Cancel back.

### Restyle text across many frames
Scope to a section, `findAll(n => n.type === 'TEXT' && n.characters === 'Old')`, load fonts, replace. Report the count.

---

## 5. Handing designs to code

When a Figma change is ready, add a line to `02_FIGMA_VS_REACT_GAPS.md` under the right area:
frame code + name + node id + one sentence on what changed. The React developer works from that list.

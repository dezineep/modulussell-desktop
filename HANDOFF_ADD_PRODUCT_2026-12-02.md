> **Note (18 Dec 2026):** `docs/` (01–04) is newer and wins where this file disagrees. In particular: customer dues ARE now designed (customer flow only), first-layer pop-up buttons are 16/32 · 16px, and spacing must use 4/8/16/24/32 tokens.

# Handoff: Add product update (2 Dec 2026)

**For:** Gemini in Antigravity
**Area:** the Add product pop-up on `#/products`
**Read first:** `GEMINI.md` in this folder. It sets the rules: Figma is the source of truth, add no new libraries, make pop-ups fill any window, and make sure `npm run build` passes.

The Figma file has been updated so the desktop Add product pop-up matches the new mobile Add Product form. This note lists what to open, what changed, how each new screen should behave, and how to check your work.

---

## 1. How to open and run it

1. In Antigravity, open the folder **`D:\Download\Sell App Project\sell-desktop-prototype`**. Run every command from this folder.
2. In the terminal:
   ```
   npm install
   npm run dev
   ```
   The app runs on **http://localhost:5560**.
3. Go to **`http://localhost:5560/#/products`**. Click **Add product** in the header, or press **N**. The Add product pop-up opens over the Products grid.
4. Figma file: `FBuShw2V6BDtlsMePanuS7`, page **"Sell Web App Version"**. To open any node below, use this link with that node's id, writing `-` instead of `:`:
   `https://www.figma.com/design/FBuShw2V6BDtlsMePanuS7/Sell---Deveopment?node-id=<id>`
   Example: `3582-66149`.
   Before you code each screen, take a screenshot of the node and read its metadata. Copy it exactly.

### Files you will touch

| File | What it holds |
|---|---|
| `src/screens/products/addproduct/AddProductModal.tsx` | Pop-up shell: header, left steps list (`TABS` array), footer |
| `src/screens/products/addproduct/BasicDetailsTab.tsx` | Step 1, Basic details |
| `src/screens/products/addproduct/DiscountsTab.tsx` | Step 2, Discounts |
| `src/screens/products/addproduct/VariantsTab.tsx` | Step 3, Variants |
| `src/screens/products/addproduct/stock/*` | Step 4, Stock & purchase price (`data.ts` holds vendors and batches) |
| `src/screens/products/addproduct/finish/MoreDetailsTab.tsx` | Step 5, More details |
| `src/screens/products/addproduct/finish/BuyTab.tsx` | Step 6, now called **BUY settings** |
| `src/screens/products/addproduct/finish/ProductAddedToast.tsx`, `PurchaseOrderFlow.tsx` | Text that mentions the product |
| `src/screens/products/addproduct/parts/popup.tsx` | Ready-made small pop-up shell. Use it for the new pop-ups. |

> **Keep the left steps list.** The owner decided that on desktop, **Discounts and Variants stay as their own steps**. Do **not** group them into one "Variants & More" step the way mobile does.
>
> **"Stock & purchase price" is no longer a step in the list.** Purchase price and stock now live on Basic details.
>
> The steps are now: Basic details › Discounts › Variants › More details › **BUY settings** (5 steps).
>
> The old Stock content (batch-wise stock, batches, Add batch, vendors, purchase price, bulk stock) still exists. It opens **in the right-hand panel** when the user clicks "Add batch-wise Stock ›" or "Edit batches ›" on Basic details.
>
> While that panel is open:
> - **Basic details stays highlighted** in the left list.
> - The panel header gets a **42 px round back button** (navy 10% fill, navy arrow) to the left of "Stock & purchase price". The back button returns the panel to Basic details.
>
> Figma: screen `3582:73486` (modal `3297:39430`).

---

## 2. Change 1: the example product is now Kaju Katli

Change this **everywhere inside the Add product pop-up and its pop-ups**: tab subtitles, header subtitle, fields, discount table, batches, purchase order, and the toast.

**Do not change the Products grid behind the pop-up.** It still shows Fresh Silver Pomfret and the other products, and that is correct.

| Old | New |
|---|---|
| Fresh Silver Pomfret | **Kaju Katli** |
| Fresh Silver Pomfret · ₹650 / Kg (header subtitle and Basic details tab subtitle) | **Kaju Katli · ₹1,100 / Kg** |
| MRP 650 | **1100** |
| Purchase price ₹400 / ₹410 | **₹780 / ₹770** |
| Category "Food & Drink › Meat & Seafood" | **Food & Drink › Sweets & Mithai** |
| Description placeholder "Fresh catch, cleaned on request…" | **Made fresh daily with pure ghee…** |
| Vendor "Sea Catch Fisheries" | **Kolkata Mithai Wholesale** |
| Vendor "Howrah Fish Market" | **Burrabazar Dry Fruits** |
| Vendor "Bose Fish Traders" | **Bose Sweets Traders** |
| Bulk discount ₹ off per kg: 39 / 78 / 104 / 130 | **66 / 132 / 176 / 220** |
| Customer pays ₹611 / 572 / 546 / 520 | **₹1,034 / 968 / 924 / 880** (struck-through MRP **₹1,100**) |
| Regular discount "₹20 off · ₹630" | **₹20 off · ₹1,080** |
| "₹650 is the final price at the counter" | **₹1,100 is the final price at the counter** |
| Origin placeholder "e.g. Bay of Bengal" | **e.g. Kolkata** |

**Product photo:** export the Kaju Katli photo from Figma. It is the image fill on the photo tile in node `3582:66149`. Save it into `public/figma/` and use it in place of the fish photo wherever the pop-up shows the product.

---

## 3. Change 2: pop-up header and steps list (all steps)

Figma reference: modal `3297:38707` in screen `3582:66149`.

- **Header:** a maroon **"Feature on BUY" toggle** now sits to the left of the close (X) button, with the small label "Feature on BUY" under it. Copy it from the Figma header.
  - It is the same toggle used on product cards. Reuse that component if the codebase has it.
  - Clicking it turns BUY on or off.
  - It is **On** by default here.
- **Steps list:**
  - The last step is renamed from "Feature on BUY" to **"BUY settings"**, subtitle **"Quick chips 500 g, 1 kg, 2 kg"**.
  - The More details subtitle becomes **"Brand, min. qty, GST & HSN"**.
- **Footer:**
  - The button that read "Next: Feature on BUY" now reads **"Next: BUY settings"**.
  - The button that read "Next: Stock & purchase price" (on Variants) now reads **"Next: More details"**.
- **Remove the "Stock & purchase price" entry** from the `TABS` array in `AddProductModal.tsx`. Keep `StockTab` as a panel that Basic details can open (see the note in §1).

---

## 4. Change 3: Basic details step

Figma: screen **`3582:66149`** (modal `3297:38707`).

**Left column, top to bottom**
1. **Product Name \*** (unchanged).
2. **MRP / Rate \*** with **Primary Unit \*** beside it.
   - "Per Unit" is renamed "Primary Unit" and gets a red asterisk.
   - The "What is MRP" text stays hidden.
3. **New row: Purchase Price** (Optional) with `₹ 780 /kg`, and **Stock** (Optional) with `9 kg`. They sit side by side, half width each.
4. **Two small link chips** under that row: navy text on a light navy pill, with a ›.
   - "Add low stock alert ›" sits under Purchase Price.
   - "Add batch-wise Stock ›" sits under Stock.
5. **Category & Sub-category \***. It is now required (red asterisk) and moves **below** Stock. It still opens the existing category picker.

**Description is removed from this step.** It moves to More details (see §7).

**Right column**
- **Product barcode (Optional):** "(Optional)" is grey.
- **Photos (Needed for BUY):** "(Needed for BUY)" is grey.
- The dark pill on the photo now reads **"3 images"** instead of "Change". It shows the photo count.

**Behaviour**
- Typing a purchase price **higher than MRP** shows the error state (§5, 1e). It is not blocking.
- **"Add low stock alert ›"** opens the Low stock alert pop-up (§5, 1c).
- **"Add batch-wise Stock ›"** swaps the right-hand panel to the **Stock & purchase price** content, with the Batch-wise tab selected. Basic details stays highlighted on the left, and the back arrow returns to the Basic details panel.

---

## 5. New states and pop-ups on Basic details (section 10)

Build these in the same order as Figma.

### 1c · Low stock alert pop-up: `4190:98630`

Pop-up: `4190:103724`, 480 wide, centred over the Add product pop-up, with a second dim overlay. Use the `Popup` shell from `parts/popup.tsx`.

- **Title:** "Low stock alert".
- **Subtitle:** "Get reminded before you run out".
- **Field:** "Remind me at", value `3`, suffix `kg`, no ₹ prefix. Focus it when the pop-up opens. Numbers only.
- **Helper text:** "You have 9 kg now. We'll notify you when stock drops to 3 kg or below."
  - The `9` is the Stock value from the form.
  - The `3` follows what the user types.
- **Footer:** keyboard hint `Esc · Cancel`. Buttons **Cancel** (secondary) and **Set alert** (primary), both 51 px tall.
- **Set alert:** closes the pop-up and shows state **1d**.
- **Cancel, Esc, overlay click or X:** close the pop-up and change nothing.

### 1d · Alert set: `4190:99602`

Same as Basic details, but the left chip now reads **"Low stock alert · 3 kg ›"**. Clicking it opens 1c again, filled with the current value.

### 1e · Purchase price above MRP: `4190:100574`

- When Purchase Price is greater than MRP, the purchase field gets a **red 1.5 px border** (`#E20013`).
- Red text **"More than MRP (₹1,100)"** appears under the field. Use the live MRP value.
- The message disappears as soon as the price is ≤ MRP.
- Saving is still allowed.

### 1f · Batch-wise stock on: `4190:101546`

This state shows when the product uses batches (after the user adds batches in step 4).

- Purchase Price and Stock become **read-only grey boxes**: fill `#F2F2F6`, text `#AAAAAA`, no border.
  - Purchase Price shows `₹ 770 – 780 /kg` (the lowest to highest batch cost).
  - Stock shows `9   kg · 2 batches`.
- The "Add low stock alert" chip is hidden.
- The right chip becomes **"Edit batches ›"**, which opens the Stock panel (Basic details stays highlighted).

---

## 6. Variant states on Basic details, plus variant photos (section 11)

### 1g · Basic details once the product has variants: `4191:99320`

- The barcode box becomes a **variant barcodes progress tile**:
  - Label: **"Variant barcodes (Optional)"**.
  - Inside the box: barcode icon, then **"9 of 15 barcodes added"** (14 px semibold).
  - Below that, a **6 px progress bar**: grey `#E4E4E4` track, green `#01AE0F` fill at 9/15.
  - Then the navy link **"Click to continue scanning ›"**.
  - Clicking the tile opens the existing **3e Scan barcodes** pop-up (`3952:87532`).
  - The bar is always **one continuous fill**, never split into segments.
- **Purchase Price and Stock** (updated 2026-12-04 to match mobile A2c) are white tappable boxes with a 1 px `#E4E4E4` border and a **›** chevron. They show the totals across variants:
  - Purchase Price: navy **₹**, **"760 – 800"** (the lowest to highest variant price), then grey **"/kg"**.
  - Stock: **"42 kg"** (the sum over all variants), then grey **"total"**.
  - If no variant has a price or stock yet, show **1h** instead (below).
- Only one chip is left: **"Low stock alert per variant ›"**. The "Set stock per variant" chip was removed because the boxes open the panel.
  - **The boxes and the chip all open the per-variant stock panel** in the right side of the modal: Figma **4b** `3582:74117` "Stock & purchase price · with variants", with a back arrow to Basic details. This is the desktop version of mobile V8.
  - Each 4b/4c row now starts with the same **40 × 40 thumbnail** as the Variants list: a photo when there is one, otherwise the box placeholder.
  - Ticking rows and pressing "Add Stock" opens **4g** `3582:78534`, the bulk Add stock pop-up (mobile V9).
  - The "add to existing stock" flow (mobile D3/D3k) is on the **Products page**, not in Add product: **07k** `3475:66871` "Add new stock · Variants" and **07k2** `3949:86880` "Selecting". Don't add it to the Add product modal.
- The photo pill reads **"6 images"** (main photos plus variant photos).
- **Step subtitles:**
  - Variants: "15 variants · 9 of 15 barcodes".
  - Stock: "Set per variant".

### 1h · Basic details · variants added, price & stock not added yet: `4279:98804`

The first-time version of 1g, added 2026-12-04 to match mobile A2e. Use it whenever the product has variants but **no variant has a purchase price or stock yet**.

- **Purchase Price** and **Stock** are white tappable boxes, not grey placeholders:
  - White fill, 1 px `#E4E4E4` border, radius 20.
  - Grey `#AAAAAA` text **"Add price"** / **"Add stock"**, and a **›** chevron on the right. No ₹ and no unit.
  - Clicking either opens the same per-variant stock panel as 1g (**4b** `3582:74117`).
- **Both chips are hidden** ("Low stock alert per variant", "Set stock per variant"). There's no stock yet, so a low-stock alert means nothing, and the boxes themselves open the panel.
- Under the two boxes, a 12 px `#8A8A8A` hint: **"Set purchase price and stock for each of the 15 variants. You can do this later."** Use the real variant count.
- Both fields stay optional, so the product can still be saved.
- Once any variant has a price or stock, switch to the 1g layout with the real values.

### 3g · Product images pop-up: `4192:99608` (pop-up `4192:100586`)

Opens when the user clicks the **photo tile** on Basic details. It is 640 wide.

- **Header:** "Product images", subtitle "3 main · 3 variant photos", and X.
- **Two big buttons side by side:**
  - **Upload from gallery** (image icon) opens the file picker. Add the picked images to Main photos.
  - **Use camera** (camera icon). Use the same file picker with `capture`, or show a "not in the prototype yet" toast.
- **"Main photos":** a row of square thumbnails.
  - The first one has a white **"Thumbnail"** tag.
  - Each has a red **trash** button that removes that photo.
  - A hint underneath: hand icon and "Drag images to arrange them". Make the thumbnails draggable to reorder (HTML5 drag and drop, no library).
- **"Variant photos" card:**
  - A stack of 3 small thumbs.
  - **"Photos for each variant"**, with sub-line "Colour 3 × Size 2", and a ›.
  - A green progress bar.
  - **"4 of 6 variants have a photo"** on the left and grey **"2 use main photo"** on the right.
  - Clicking the card opens **3h**.
- **Footer:** `Esc · Close` hint and a **Done** primary button. Done closes the pop-up and returns to Basic details.

The Figma pop-up shows pressure-cooker photos, because it was copied from mobile. Copy what Figma shows.

### 3h · Variant photos pop-up: `4192:101003` (pop-up `4192:101981`)

It is 720 wide and replaces 3g; it is not stacked on top of it.

- **Header:** "Variant photos", subtitle "12 variants · 8 have a photo".
- **Search box** "Search variants" with a sort icon. It filters the rows as you type.
- **Filter chips:** **All 12** (selected, solid navy), **No photo 4**, **Has photo 8**. They filter the list, and the counts come from the data.
- **Hint line** "Add photos to each variant, or pick only the ones without", with the navy underlined link **"Select Only Imageless"** on the right. The link switches the filter to "No photo".
- **List:** scrolls inside a fixed 460 px area; the footer stays visible. Each row has:
  - A 48 px thumbnail. A variant with no photo shows the grey package placeholder (copy it from Figma).
  - Grey value chips, e.g. `Black` and `3 L · Glass lid`.
  - The line "1 photo", "2 photos", or "No photo · uses main photo".
  - On the right, two 40 px outlined icon buttons: **Gallery** and **Camera**. Gallery opens the file picker; the picked photo becomes that variant's photo, and the counts update.
  - Dashed dividers between rows.
- **Footer:** `Esc · Close` and **Done**. Done goes back to 3g.

---

## 6b. Change: adding variants (Variants step), desktop version

The **suggested attribute chips** ("Choose an attribute (Suggested)": Size / Colour / Material / + Custom) are **removed completely** because of a backend limitation. Do not show suggestions anywhere.

**Desktop has no pop-up or sheet for adding attributes.** The owner wants people to type straight into an **attribute table** in the right panel. Mobile uses an "Add attribute" button and a New attribute sheet; do **not** build those on desktop.

### The attribute table (used in every state below)

**No card around it:** no outer border, no background, no side padding. The rows sit flush with the panel edges, so inputs line up with the "Variants" title.

- **Head row:** no fill, no side padding, 4 px bottom padding, grey 12 px Medium text.
  - "Attribute" (220 px column).
  - "Values · press Enter or comma after each".
- **One row per attribute:** padding 12 top/bottom, 0 left/right, gap 12, items centred vertically, separated by 1 px `#E4E4E4` lines. Each row has three parts:
  1. **Attribute name input:** 220 px wide, 46 px tall, radius 12, 1 px `#E4E4E4` border, 14 px Medium text. Placeholder "e.g. Size, Colour, Flavour".
  2. **Values box:** fills the remaining width, min 46 px tall, radius 12, 1 px `#E4E4E4` border.
     - It holds wrapping **pills**: navy 10% fill, navy 14 px Medium text, radius 30, padding 7/12, with an × that removes the value.
     - After the pills comes a text input. Placeholder "Type a value, press Enter", or "Add more…" once there are pills.
  3. **Delete button**, a 46 × 46 square that matches the input height. Radius 12, fill `#FEF0EF`, 1 px `#F8C9C4` border, 22 px red `#D92D20` trash icon centred. It removes the whole row. Faded to 30% when the row is empty.
- **Focus:** the focused input gets a **1.5 px navy border** and a navy caret.
- **Last line:** "+ Add another attribute" in navy 14 px Medium, padding 14 top/bottom, 0 left. It adds a new empty row and focuses its name input. It is faded to 40% while the last row has no name yet.

**Keyboard:**
- Enter in a name input moves the focus to that row's values input.
- Enter or a comma in a values input turns the typed text into a pill.
- Backspace in an empty values input removes the last pill.
- Tab moves through the inputs as normal.

### Preview under the table

Show this once at least one value exists.

- **"8 variants will be created"** (14 px SemiBold), then grey "· 4 sizes × 2 colours".
- Below it, wrapping grey chips (`#F2F2F6`, radius 8, 12 px Medium, `#444`) for every combination: `S · Black`, `S · White`, … The list updates live as pills are added or removed.

### Header button

The section header row shows "Variants / Optional · sell one product in different sizes, colours or flavours" on the left. On the right is a compact navy **Generate N Variants** button.

- N = the product of the value counts in each row.
- When there are no values, it shows "Generate variants" at 40% opacity and is disabled.
- Clicking it creates the variant list (the existing **3 Variants** table screen).

### States in Figma

| Screen | Node | What it shows |
|---|---|---|
| 3a · Empty | `3582:68673` (tab content `3316:39909`) | A lavender hint card (navy 5% fill, radius 16) with a small jars illustration (`4118:37877` at 45%), "What makes each variant different?" and "Name an attribute like Size or Flavour, then type its values. Every combination becomes a variant." Under it, the table with **one empty row**, name input focused. Generate disabled. |
| 3a1 · Naming a new attribute | `4201:100487` | Size row filled (S M L XL). The second row's name was just typed: "Colour", caret, navy border. Its values box is empty. Preview "4 variants will be created · 4 sizes"; button "Generate 4 Variants". |
| 3a1b · Typing values | `4201:101825` | The Colour values box is focused with Black, White pills and "Nav" being typed. Under the table: grey 12 px hint "Press Enter or comma to add "Nav" · Backspace removes the last value". |
| 3a2 · Ready | `3582:69304` (tab content `3316:40326`) | Size (S M L XL) and Colour (Black, White). Preview of 8 combos. "Generate 8 Variants" enabled. |

Click path in Figma: 3a → 3a2, 3a2 "+ Add another attribute" → 3a1 → 3a1b → 3a2. In code these are just one live component with real typing, not separate screens.

### Generated variants list: thumbnail per row (matches mobile V3)

Figma: 3 Variants `3297:39143`, and the same table in 3b, 3c, 3d, 3e and 3f.

- Each row's **Variant** cell now starts with a **40 × 40 thumbnail**, radius 10, 12 px gap before the value chips. The thumbnail is vertically centred.
- **When the variant has a photo**, show it with object-fit cover. In Figma the first three rows have photos.
- **When it has no photo**, show a square filled `#6F6F6F` at 8% opacity with the grey box/package icon centred, like mobile `AP/Variant Row`.
- The photo comes from the variant photos set in pop-up 3h. Update the thumbnail as soon as a photo is assigned.
- **Bulk action bar** (shows when rows are selected): **MRP · Image · Barcode · Stock · Delete**. The old "On BUY" bulk button is removed. BUY is decided per product with the header toggle.
  - **Stock** (package icon) sets stock for the selected variants in one go, like mobile V9 "Add Stock · 3 selected variants". It opens **the one shared Add stock pop-up**, Figma **4g** `3582:78534` (pop-up `3366:52312`). Build it once as a shared `AddStockPopup` component. It is opened from both the Variants step (this bar) and the Stock panel (4c "Add Stock"). Closing it returns to whichever screen opened it.
    - 600 px wide, centred. Title "Add stock", subtitle "For the N selected variants", Close (Esc).
    - Segmented control: **Single Stock** (default) | **Batch-wise**.
    - Hint "One stock number for each selected variant."
    - Two fields side by side: **Stock each** (`10`, suffix `pcs`) and **Purchase Price** (Optional, `₹ 180`, suffix `/pc`).
    - **Low Stock Alert** (Optional, `2 pcs`), then "We'll remind you when any variant falls below this."
    - **No Vendor field.** It is hidden to match mobile V9.
    - Footer: Esc hint, **Cancel** and **Apply to N variants**. Apply writes the stock into each selected variant, then closes.
    - Batch-wise switches the body to the batch-wise layout already used in Basic details (1f).
- The thumbnail is display only. It has no click action in this step; photos are managed through the "Image" bulk button.

---

## 6c. Change: Product added pop-up illustration

Figma: `3951:88344` (pop-up `3951:88985`).

The illustration at the top is now the mobile **illus/product-added**: a green check badge on a pale green circle with confetti dots, 160 × 116. Export it from node `4195:100177` and use it in place of the old artwork.

Everything else stays as it is:
- "Product added".
- "Kaju Katli is ready to sell".
- The card with "Live on your BUY store" and Share, plus "Print barcode label ›".
- The **Add another product** and **View product** buttons.

---

## 7. Change 4: More details step

Figma: screen `3582:71828` (modal `3301:39387`), Product Info tab.

- **Add the Description field** at the bottom of Product Info, under Quick Facts.
  - Label "Description (Shown on BUY)".
  - A 0/300 counter.
  - A textarea with placeholder "Made fresh daily with pure ghee…".
  - Move the existing textarea and its state out of `BasicDetailsTab.tsx` and into here.
- Change the Origin placeholder to **"e.g. Kolkata"**.
- The footer's secondary button now reads **"Next: BUY settings"**.

---

## 8. Change 5: BUY settings step (was "Feature on BUY")

Figma: screen `3582:72459` (modal `3297:39599`, tab content `3297:39692`).

- **Section header:** "BUY settings", subtitle **"Kaju Katli · Live on BUY"**.
  - **Remove the second On BUY toggle** at the right of this header. The pop-up header toggle (§3) is now the only one.
- **New block 1: "How customers order on BUY"**, with "Min. 500 g" on the right.
  - **"Quick quantity chips"** row: title, sub-line "Customers tap one to add that amount to the cart", and a navy toggle (On).
  - A **2-column grid** of chips: `500 g`, `1 kg`, `2 kg`. Each chip is an outlined box with a red trash icon that removes it.
  - The last cell is a navy-bordered input **"Enter quantity"** with a **kg ▾** unit picker. Pressing Enter adds a new chip.
  - When "Quick quantity chips" is switched off, hide the chip grid.
  - A dashed divider.
  - **"Allow custom quantity"** row: sub-line "Customers can also type their own amount (500 g or more)" and a navy toggle (On).
- **New block 2: "Variants on BUY"**, with "6 of 8 live" on the right.
  - A white card **"Choose variants"** with a ›.
  - A 3-colour bar: green 6, grey 1, red 1.
  - A legend: ● 6 live · ● 1 turned off · ● 1 needs stock.
  - Clicking it can show a "not in the prototype yet" toast. That screen is not designed for desktop yet.
- **Keep the existing "Needed to go live" card** (Product name, MRP, Photo, Stock, Category, "All 5 done") **below** these two blocks.
- **Remove the old blocks:**
  - "Quantity sets customers can buy" (the 500 g / 1 kg / 2 kg boxes with "+ Add quantity set").
  - The old "Allow custom quantity" row.
  - "Preview on BUY".
- The tab content scrolls. **Do not make the pop-up taller.** All Add product steps stay 1120 × 800 with the footer in the same place.

---

## 9. Click map (what opens what)

| From | Click | Goes to |
|---|---|---|
| Basic details | "Add low stock alert ›" | 1c Low stock alert pop-up |
| 1c | Set alert | Basic details with chip "Low stock alert · 3 kg ›" (1d) |
| 1c | Cancel / Esc / X / overlay | Back to Basic details, no change |
| Basic details | "Add batch-wise Stock ›" | Right panel swaps to Stock & purchase price (Basic details stays highlighted) |
| Basic details (batch-wise on) | "Edit batches ›" | Same Stock panel |
| Stock panel | Back arrow | Back to the Basic details panel |
| Variants (empty) | Type in the first row | The table grows as you type (no pop-up) |
| Attribute table | + Add another attribute | New empty row, name input focused |
| Attribute table | Enter / comma in values | Adds a pill, preview updates |
| Variants header | Generate N Variants | Variants table (3) |
| Basic details | Purchase price > MRP | Red error (1e) |
| Basic details | Photo tile | 3g Product images |
| 3g | "Photos for each variant" card | 3h Variant photos |
| 3h | Done | 3g |
| 3g | Done | Basic details |
| Basic details (with variants) | Barcode progress tile | 3e Scan barcodes pop-up |
| Header | BUY toggle | Toggles BUY on/off (all steps) |
| Footer on More details | "Next: BUY settings" | Step 6 |

---

## 10. Out of scope this time

- The Products grid and list behind the pop-up (product names and photos there are unchanged).
- The mobile-only screens: Vendors tab, purchase-order receive flow, Product Overview changes, category-filter empty states.

---

## 11. Before you finish

- [ ] `npm run build` passes.
- [ ] At **1440 × 1024**, each screen above matches its Figma node pixel for pixel. Compare against screenshots.
- [ ] At **1440 × 730**, nothing is cut off: footers stay visible and long content scrolls.
- [ ] No "Fresh Silver Pomfret", "₹650" or fish vendor is left inside the Add product pop-up. The grid behind it can keep them.
- [ ] Every pop-up opens with `pop-in` and closes with `pop-out`. Esc closes the top-most pop-up only.
- [ ] Update `GEMINI.md` §3 (the `#/products` row) to list what you added, and write a short report of anything in Figma that looked odd.

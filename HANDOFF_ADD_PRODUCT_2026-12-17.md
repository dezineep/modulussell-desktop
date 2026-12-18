> **Note (18 Dec 2026):** `docs/` (01–04) is newer and wins where this file disagrees. In particular: customer dues ARE now designed (customer flow only), first-layer pop-up buttons are 16/32 · 16px, and spacing must use 4/8/16/24/32 tokens.

# Handoff · Add product flow (desktop) · 17 Dec 2026

**For:** Gemini Antigravity, which will write the code.
**Read first:** [`GEMINI.md`](GEMINI.md). It covers how the app is built, the layout rules, motion, reuse and the definition of done.

**This file replaces `HANDOFF_ADD_PRODUCT_2026-12-02.md`.** Do not follow the old file. Its vendor parts are out of date, and its "1c Low stock alert" frame is now a different screen.

---

## 0. Where things are

| What | Where |
|---|---|
| React app | `D:\Download\Sell App Project\sell-desktop-prototype` |
| Add product code | `src/screens/products/addproduct/` |
| Opened from | `src/screens/products/Products.tsx` (the "Add product" button opens `AddProductModal`) |
| Figma file | `FBuShw2V6BDtlsMePanuS7`, page **Sell Web App Version** (`3071:41171`) |
| Figma sections | **10** Details & discounts `3465:62421`<br>**11** Variants `3465:62422`<br>**12** Stock & batches `3465:62423`<br>**13** More details & Feature on BUY `3465:62424` |

Every frame is 1440×1032. It shows the Products page, with the Overlay over it, and the **Add product modal at (160,116), 1120×800**. Small pop-ups sit centred above the modal, with a second ("stacked") overlay between the two.

Figma links use this format: `https://www.figma.com/design/FBuShw2V6BDtlsMePanuS7/Sell---Deveopment?node-id=<id with - instead of :>&m=dev`

**How to copy a frame:**
- Pull it with Figma MCP `get_design_context` on the **Modal / Pop-up node id**, not on the whole frame. The frame also contains the sidebar and the Products page, which already exist in the code.
- Then localise the assets with `node scripts/localize.mjs`. See GEMINI.md §6.

---

## 1. The current code is out of date

Every file in `addproduct/` was last changed on 26–27 Nov. Nobody has implemented the December handoff yet. Here is what the code has now and what Figma wants:

| Area | Code today | Figma now |
|---|---|---|
| Example product | Fresh Silver Pomfret · ₹650 / Kg | **Kaju Katli · ₹1,100 / Kg**, Food & Drink › Sweets & Mithai |
| Steps list (`STEPS` in `AddProductModal.tsx`) | 6 steps, including "Stock & purchase price" and "Feature on BUY" | **5 steps**, listed in §2. Stock is not a step any more. The **"Feature on BUY" toggle card** sits at the bottom of the steps column. |
| Basic details | Has Description; Category optional; photo strip | Description has moved to More details. Category is **required**. A **Purchase Price + Stock** row is added. The right column holds the barcode and photo cards. See §3. |
| Stock | A step of its own (`stock/StockTab.tsx`) | **No variants:** the Stock field opens the **Add stock pop-up**, and batches use the **Batch-wise stock pop-up**.<br>**With variants:** the Stock field opens the **Stock & purchase price panel**, which replaces the content column and has a back arrow. See §5. |
| Vendors | `stock/VendorPicker.tsx`, vendor rows in BatchPopup, BulkPopups, data, parts and StockTab, and `finish/PurchaseOrderFlow.tsx` | **Removed everywhere (3 Dec).** No vendor UI in Add product. See §8. |
| Discounts | Regular / Bulk, no variant awareness | Adds per-variant discount (2c–2e) and bulk counted across variants (2f) |
| More details | Brand, min qty, GST, HSN, quick facts | Two inner tabs, **Product Info · Tax**. Description lives here. Custom GST. |
| BUY step | "Feature on BUY" | Renamed **"BUY settings"**: quick chips, custom quantity, Variants on BUY, "Needed to go live" checklist |
| Barcode | Inline input in Basic details | **Add barcode pop-up** (scanner, type, generate, already-used error) |
| Product added | Toast only | Toast (7) **and** pop-up (7b) |

---

## 2. Modal shell (`AddProductModal.tsx`)

Keep the structure that is already there:
- 1120×800 card with 28px padding.
- 272px steps column with the sliding pill.
- Scrolling content column.
- 68px footer.

**Header**
- Title "Add product".
- Subtitle:
  - First time, nothing typed yet: **"New product"**.
  - Once a name and MRP exist: **"Kaju Katli · ₹1,100 / Kg"**. Build it live from Name · MRP / Unit.

**Steps.** Each subtitle is live; the empty / filled examples are taken from Figma.

| key | Title | Empty subtitle | Filled examples |
|---|---|---|---|
| basic | Basic details | Name, price & stock | Kaju Katli · ₹1,100 / Kg |
| discounts | Discounts | Bulk order or customer price | Bulk order · 4 ranges / ₹20 off · ₹1,080 / 10% off · ₹359 – ₹494 / Bulk order · 4 ranges · all variants / **More than lowest MRP** (error state) |
| variants | Variants | Size, colour, pack & more | Not added yet / Size · 4 to create / Size & colour · 8 to create / 8 variants · size & colour / 15 variants · 9 of 15 barcodes |
| more | More details | Brand, min. qty, GST & HSN | Brand · 3 quick facts |
| buy | BUY settings | Quick chips & online selling | Quick chips 500 g, 1 kg, 2 kg |

- The `buy` step keeps its BUY-red active pill and icon.
- Re-download the step icons from the Figma steps list. They may have changed.

**Feature on BUY card.** It sits at the bottom of the steps column, so it is not a step.
- Text: "Feature on BUY" / "Show in your online store".
- It has a toggle: grey when off, BUY red `#C8102E` when on.
- First time it is **off**. In the filled frames it is **on**.
- Frame 3a (empty variants) does not show the card; treat that as a Figma omission and keep the card.

**Footer**
- Left hint: "Only Basic details are required · you can add the rest later".
- Right side: **"Next: {next step}"** (secondary) and **"Save product"** (primary).
- On the last step (BUY settings) the secondary button reads **"Back"**.
- Keep the existing behaviour.

---

## 3. Basic details

### 3.1 First time / empty: 1z · `4698:105095` (modal `4698:106138`)

**Left column (fields)**
1. **Product Name \*.** Placeholder "e.g. Kaju Katli". **Autofocus**, navy focus border.
2. **MRP / Rate \*** with a ₹ prefix and placeholder "Enter MRP", next to **Primary Unit \***, a dropdown with "/ Piece" and a chevron.
3. **Purchase Price**, a typed input:
   - ₹ prefix, placeholder "Enter cost".
   - Suffix "/piece". The suffix follows the unit, so "/kg" when the unit is Kg.

   Next to it is **Stock**, a **button-field**:
   - Placeholder "Add stock" with a › chevron.
   - The whole field is clickable, with a pointer cursor.
   - It opens **Add stock** (§5.1).
4. **Category & Sub-category \*.** A grid icon, "Select category" and a chevron. It opens **Select category** (§3.3).

**Right column (cards)**
- **Add product photos.** Dashed border card: "Drop here or browse · JPG or PNG".
- **Add barcode.** Solid border card: "Scan or generate". It opens **Add barcode** (§3.4).
- Remember: upload and add tiles stay **white with a #E4E4E4 border**, never a lavender fill.

### 3.2 Field states reference: `4700:105387`

Figma note: *"Purchase Price is a typed input. Stock is a button-field that opens Add stock."*

The five states:
1. **Empty.**
2. **Typing in Purchase Price.** Navy border with a caret.
3. **Hover on Stock.** Pointer cursor; the whole field is clickable.
4. **Filled.** Purchase Price "₹ 780 /kg", Stock "9 kg".
5. **Filled with alert / batches.** A grey helper line under Stock reads "Alert at 3 kg · 2 batches".

### 3.3 Filled and other states

| Frame | id | What changes |
|---|---|---|
| **1 Basic details** | `3582:66149` (modal `3297:38707`) | **Right column:**<br>• Label "Product barcode (Optional)" + "Add barcode" card (subtitle "Scan, type or generate one").<br>• Label "Photos (Needed for BUY)": 3 thumbnails, the first tagged **Thumbnail**, each with a red delete. Then the "Add more photos" card.<br>• **Variant photos** card: stacked thumbs, "Size 4 × Colour 2", green progress bar, "5 of 8 have a photo · 3 use main photo", chevron. It opens **3h**. |
| **1z8 Barcode added** | `4712:107215` | After saving a barcode, the Add barcode card shows the saved code. Copy this state from Figma. |
| **1d Low stock alert set** | `4190:99602` | Under Stock: "Alert at 3 kg" |
| **1e Purchase price above MRP** | `4190:100574` | Purchase Price 1200 gets a red border, and red helper text **"More than MRP (₹1,100)"** under it. This is a warning; it does not block saving. |
| **1f Batch-wise stock on** | `4190:101546` | Purchase Price becomes a read-only range "770 – 780". Stock reads "9 kg" with "2 batches" under it. |
| **1g With variants** | `4191:99320` | Purchase Price "760 – 800", helper "Across 15 variants". Stock "42 kg", helper "Total of 15 variants". The right column replaces the barcode card with a **"Variant barcodes (Optional)"** card: "9 of 15 barcodes added", link **"Continue scanning"**, which opens 3e. Photos show "6 images". |
| **1h With variants, price & stock not added yet** | `4279:98804` | Purchase Price placeholder "Enter cost", helper "Same for all 15 variants". Stock placeholder "Add stock", helper "For 15 variants". Clicking Stock opens the **Stock & purchase price panel** (4b). |

**Select category** pop-up · **1a** `3812:83985` (pop-up `3812:85068`, 880×760)
- Title "Select Category", subtitle "For your store · pick one to see its sub-categories".
- Search field.
- Groups, each with a count: Dairy Products 6, Frozen Foods 3, Dry Fruits & Spices 3. Each group holds category tiles.
- Link "Not here? Browse all store types".
- Footer: Esc Close · Enter Open category.

**Select sub-category** pop-up · **1b** `3812:86729` (pop-up `3812:87652`)
- A left rail of categories; the right side shows the chosen category's sub-categories as a list.
- Search "Search in Dairy, Bread & Eggs".
- Footer: Esc Close · Enter Select · **"Skip & Add Just Dairy, Bread & Eggs"**.

Note on 1a and 1b: the modal behind these pop-ups is an **older Basic details layout** (it still shows Description and Category "(Optional)"). Copy **only the pop-ups**. `CategoryPicker.tsx` already exists, so restyle it to match.

### 3.4 Add barcode pop-up (no variants): 480×610

| Frame | id | Pop-up | Content |
|---|---|---|---|
| **1z5 Waiting for scanner** | `4711:106285` | `4711:107719` | Title "Add barcode", subtitle "One barcode for this product".<br>Scanner block: "Ready to scan · Scan the barcode on the pack." with a **"Listening"** live chip that pulses.<br>Input "Or type the number under the bars", placeholder "e.g. 8901 0382 1544 7".<br>An "or" divider.<br>Card "No barcode on the pack? We'll create one. Print it later from Products." with a **Generate** button.<br>Footer: Esc Cancel · **Save barcode**, disabled until there is a code. |
| **1z6 Scanned** | `4711:107788` | `4711:109222` | The block turns to success: "Barcode scanned · EAN-13 / Scan again to replace it." with a **"Scanned"** chip. Field "Barcode number" shows 8901526300143. |
| **1z7 Code already used** | `4711:109270` | `4711:110704` | Block: "Scan a different pack / Or type another number below." The input shows the duplicate 8901526300129 in the error state, with red text **"Already used by Kaju Katli · 250 g. Scan a different code."** and the link **"Open that product ›"**. |

**Prototype behaviour**
- Typing into the field is enough to stand in for a scanner. Also listen for a fast run of keystrokes ending in Enter, the way a USB scanner types.
- To demo the duplicate state, treat the code `8901526300129` as already used.
- Generate fills a random EAN-13 and shows the Scanned state.

---

## 4. Discounts (`DiscountsTab.tsx`)

Header "Discounts", subtitle "Optional · on MRP or for bulk orders". A segmented control switches **Regular Discount | Bulk Order Discount**.

| Frame | id | Content |
|---|---|---|
| **2 Bulk** | `3582:66780` (modal `3297:38889`) | Intro "Buy more, pay less — set a bigger discount for customers who buy more."<br>"Quantity ranges", with a **₹ / %** toggle.<br>Table columns: **Customer buys · Discount · Customer pays · Saving**.<br>Rows: 2 kg up to 5 kg · 66 ₹ off / kg · ₹1,034 / kg · ~~₹1,100~~ 6% off … up to "25 kg & above · 220 · ₹880 · 20% off".<br>"Add another range". |
| **2a Regular** | `3582:67411` (modal `3364:51186`) | "Same discount for every customer, whatever quantity they buy." / "Leave empty to sell at MRP."<br>A Discount input (₹ 20 off) with a ₹ / % toggle.<br>A "Price after discount" box: **₹1,080**, 3% off. |
| **2b Customer price hidden** | `3948:86432` | The same bulk table **without** the Customer pays and Saving columns. This is the state when the MRP is empty. |
| **2c Regular · Variants** | `4823:108272` | Copy: "Applies to all 8 variants. To give a variant a different discount, open Discount per variant."<br>Input 10 % off. Price after discount "₹359 – ₹494 · 10% off".<br>A collapsed row **"Discount per variant"**, "10% on all 8 variants · ₹359 – ₹494", with a chevron. |
| **2d Discount per variant open** | `4823:109768` | The row expands into a table: **Variant · MRP · Discount · Customer pays**. There is one row per variant (chips S / Black and so on) with an editable discount. An edited row shows an **"Edited"** tag.<br>The header reads "10% on 7 variants · 1 changed", with the link **"Reset to 10%"**.<br>The copy changes to "Applies to all 8 variants. Change any variant below." |
| **2e ₹ more than lowest MRP** | `4824:108778` | ₹ mode with 450 off. This is an error: red **"More than lowest MRP (₹399 · S / Black)"**, and the step subtitle turns into the same error text. |
| **2f Bulk · Variants · counted across product** | `4824:110283` | Units are pcs. An info line reads "All 8 variants count together. 2 S / Black + 3 M / White = 5 pcs, so the 5 – 10 pcs price applies to all 5."<br>Customer pays and Saving show **ranges** ("₹379 – ₹522", "₹399 – ₹549"). |

**Rules**
- Use variant mode (2c–2f) when variants exist; otherwise use 2 / 2a.
- Customer pays = MRP − discount. Saving % is rounded.

---

## 5. Stock

### 5.1 Add stock pop-up (product without variants): 480×341

| Frame | id | Pop-up | Content |
|---|---|---|---|
| **1z2 First time** | `4702:105385` | `4702:106908` | Title "Add stock", subtitle "How much do you have right now?"<br>**Stock in hand**: big input, 0, unit kg.<br>**Low stock alert** (Optional): input with unit kg. Helper "Set an alert to get reminded before you run out."<br>Link button **"Add batch-wise stock"**.<br>Footer: Esc Cancel · **Add stock**. |
| **1c Filled** | `4190:98630` | `4190:103724` | Stock 9 kg, alert 3 kg. The helper becomes "We'll remind you when stock drops to 3 kg." The button reads **Save stock**. |

**Behaviour**
- **Save** writes the values back to the Stock field (states 4 and 5 in §3.2).
- **"Add batch-wise stock"** swaps this pop-up for the Batch-wise pop-up. Use a cross-fade or height morph, not close and reopen.

### 5.2 Batch-wise stock pop-up: 720 wide

| Frame | id | Pop-up | Content |
|---|---|---|---|
| **1z3 First batch** | `4703:105697` | `4703:107120` (720×430) | Title "Batch-wise stock", subtitle "Each delivery with its own expiry and purchase price".<br>"Stock in hand" header with "Billing sells the earliest expiry first".<br>Table columns: **Batch no. · Quantity \* · Expiry date · Purchase price**. One empty row: e.g. B-2041 · kg · Select date · ₹ Optional.<br>"+ Add batch". "Total 0 kg". Low stock alert (Optional, kg).<br>Link **"Switch to single stock"**.<br>Footer hints: "Tab next field · Enter new batch · Esc back". Buttons: **Back · Save stock**. |
| **1z4 2 batches** | `4703:107174` | `4703:108597` (720×485) | Summary: **9 kg** in 2 batches · "Next expiry 21 Nov · billed first".<br>Rows:<br>• B-2041 · 4 kg · 21 Nov 2026, with an orange **"2d left"** chip · ₹770<br>• B-2058 · 5 kg · 30 Nov 2026 · ₹780<br>Total 9 kg. Alert 3 kg.<br>Hint changes to "Click a batch to edit · Enter new batch". |

**Behaviour**
- Enter adds a new row and focuses its Batch no.
- **Back** returns to the Add stock pop-up.
- **Save stock** sets Stock to the total, and sets Purchase Price to the min – max range (state 1f).
- **"Switch to single stock"** with 2 or more batches opens a confirm (4h below).

### 5.3 Stock & purchase price panel (product with variants)

The panel opens from the Stock field when variants exist (1h → 4b):
- It **replaces the content column**; the steps list keeps **Basic details** active.
- Its header has a **42px round back button (←)**, the title "Stock & purchase price" and the subtitle "Optional · track stock, purchase price and batches".
- The back button returns to Basic details.

| Frame | id | Content |
|---|---|---|
| **4b with variants** | `3582:74117` (modal `3316:39475`) | Intro "Type the stock you have now, or open a variant for batches. Tick variants to add stock to several at once."<br>"Stock by variant", "Total 10 pcs · 3 in stock · **Select**".<br>Table columns: checkbox · **Variant** (thumb, chips, "Single stock" / "2 batches") · **Purchase price** (input, or "Add price", or "By batch") · **Stock in hand** (input with "pcs"; 0 shows in red) · › chevron.<br>Rows are separated by **dotted dividers**. "Low stock alert · per variant" (3) sits at the bottom. |
| **4c 3 variants selected** | `3582:74748` (modal `3318:39761`) | A selection bar: "8 Variants **3 selected**", with actions **Purchase price · Add Stock**. |
| **4f Purchase price** pop-up | `3582:77903` (pop-up `3366:52059`) | "One purchase price for the 3 selected variants". Input ₹180 /pc. "Change any one later by typing on its row." Footer: **Apply to 3 variants**. |
| **4g Add stock** pop-up | `3582:78534` (pop-up `3366:52312`) | "For the 3 selected variants". "One stock number for each selected variant." Fields: Stock each (10 pcs), Purchase Price (₹180 /pc), Low Stock Alert (2 pcs). Footer: **Apply to 3 variants**. |
| **4 Batches (single product, panel)** | `3582:73486` (modal `3297:39430`) | The older panel version of batches. **For a product without variants, use the pop-ups in §5.1–5.2 instead.** Re-use this layout only when a variant row's › chevron is clicked, to show that variant's batches. |
| **4d Add batch** pop-up | `3582:75379` (pop-up `3351:51128`) | "Stock that arrived together".<br>Fields: Quantity \* 5 kg, Batch No., Expiry Date (26 Nov 2026), Purchase Price ₹770.<br>An orange "Expires in 2 days." note.<br>Footer: Esc Cancel · Ctrl+Enter **Save batch**. |
| **4e Edit batch** pop-up | `3582:77272` (pop-up `3355:50877`) | The same fields, with subtitle "B-2042 · added 20 Nov". Button **Save changes**. |
| **4h Switch to single stock?** pop-up | `4218:100685` (pop-up `4218:101625`) | Title "Switch to single stock?", subtitle "B-2041 · B-2042".<br>Body: "Your 2 batches will be merged into one stock of 9 kg. Batch numbers and expiry dates will be deleted, and the purchase price becomes the average ₹776/kg."<br>Buttons: Cancel · **Merge batches** (danger). Compute the weighted average live. |

**Reuse**
- `stock/parts.tsx` (Toggle, Radio, useKeys), `stock/BatchPopup.tsx` and `stock/BulkPopups.tsx` already exist. Restyle them and strip the vendor parts.
- Remove the `stock` entry from `STEPS`. `StockTab` is now rendered as the panel, behind a `showStock` state in `AddProductModal`.

---

## 6. Variants (`VariantsTab.tsx`)

| Frame | id | Content |
|---|---|---|
| **3a Empty attributes** | `3582:68673` | Header "Variants", subtitle "Optional · sell one product in different sizes, colours or flavours". "Generate variants" block with two columns, **Attribute** and **Values · press Enter or comma after each**. Placeholders: "e.g. Size, Colour, Flavour" / "Type a value, press Enter". "Add another attribute". An empty-state illustration with "What makes each variant different?" and a short explainer. |
| **3a1 Naming a new attribute** | `4201:100487` | Size: S M L XL chips + "Add more…". A new empty Colour row.<br>A preview box: "**4 variants will be created** · 4 sizes" with chips.<br>Button **Generate 4 Variants**. |
| **3a1b Typing values** | `4201:101825` | Colour: Black, White, then "Nav" being typed. Hint "Press Enter or comma to add "Nav" · Backspace removes the last value".<br>Preview "8 variants · 4 sizes × 2 colours" with combination chips. |
| **3a2 Values picked** | `3582:69304` | The final state before **Generate 8 Variants**. |
| **3 Variants table** | `3582:68042` (modal `3297:39026`) | Subtitle "Optional · each option can have its own price and stock". "Search variants", "8 Variants", "Select".<br>Columns: **Variant · MRP · Stock**. Each row has a thumb and chips. Empty cells show "Add". The stock unit is pcs. |
| **3b 3 selected** | `3582:69935` (modal `3315:39372`) | A bulk bar "8 Variants 3 selected", with actions **MRP · Stock · Barcode · Image · Delete**. |
| **3c Apply MRP** pop-up | `3582:70566` (pop-up `3366:51493`) | "One MRP for the 3 selected variants", ₹399. "Change any one later by typing on its row." Button **Apply to 3 variants**. |
| **3d Delete variants** pop-up | `3582:71197` (pop-up `3366:51806`) | "Delete 3 variants?", subtitle "M · White, L · Black, L · White". Body "These variants, with their MRP and stock, will be removed from this product. This can't be undone." Button **Delete 3 variants** (danger). |
| **3e Scan barcodes** pop-up | `3952:87532` (pop-up `3952:88640`) | "Barcodes for 3 variants". Subtitle "Use a USB or Bluetooth barcode scanner, or type the number".<br>"How to add them", two choice cards:<br>• **Generate barcodes** ("We make a new barcode for each variant…")<br>• **Scan barcodes on the tags**<br>"Selected variants · 1 already has a barcode", with a list of row states:<br>• Saved · 8901526300129<br>• Already has one · … · kept<br>• **Scanning now** (active row with input "Waiting for scanner…")<br>Button **Save 1 barcode** (the count is live). |
| **3f Code already used** | `3952:88742` | The active row shows red "Already used on M / Black. Scan the L / Black tag again." |
| **3g Product images** pop-up | `4192:99608` (pop-up `4192:100586`) | "Product images", "3 main · 3 variant photos". A drop zone "JPG or PNG · up to 5 MB each · first photo is the thumbnail".<br>"Main photos" with a Thumbnail tag. Hint "Hover a photo · use ← → to reorder, ★ to make it the cover".<br>A "Variant photos" summary card (4 of 6 · 2 use main photo).<br>Footer: Esc Close · **Done**. Opens from "Add more photos" or "6 images". |
| **3h Variant photos** pop-up | `4192:101003` (pop-up `4192:101981`) | "Variant photos", "12 variants · 8 have a photo".<br>Search. Filter chips **All 12 · No photo 4 · Has photo 8**.<br>Line "Add photos to each variant, or pick only the ones without", with the link **Select Only Imageless**.<br>Each row has a thumb, variant chips, "1 photo" / "No photo · uses main photo" and an **Upload** button. Footer **Done**. |
| **3h2 3 selected** (new) | `4831:48638` (pop-up `4831:49833`) | Rows become selectable: "3 of 12 selected · **Clear selection**". The per-row Upload buttons hide.<br>The footer hint reads "The same photos will be added to all 3 selected variants", with the primary button **Upload photos for 3**. |

**Data rules**
- Every combination of attribute values becomes one variant.
- The variants subtitle is live ("Size · 4 to create" → "8 variants · size & colour").
- 3h uses a pot / cookware example ("Black · 3 L · Glass lid"). Keep that copy as Figma has it, or swap it for the Kaju Katli sizes if the user prefers. Ask the user.

---

## 7. More details, BUY settings, Product added

| Frame | id | Content |
|---|---|---|
| **5 More details** | `3582:71828` (modal `3301:39387`) | Inner tabs **Product Info · Tax** (use `TabSwitcher`). **Product Info** holds:<br>• Brand "e.g. Amul".<br>• Minimum sell quantity 0.5 Kg, "Customers can't order less than this".<br>• **Quick Facts** (Optional, "Shown on BUY under the product"): Grade Premium · Shelf life · Storage Keep refrigerated · Origin "e.g. Kolkata" · "Add your own".<br>• **Description** "(Shown on BUY)", 0/300 counter, placeholder "Made fresh daily with pure ghee…". |
| **5b Tax · Custom GST** | `3951:87103` (modal `3951:87957`) | GST rate chips 0% · 5% · 12% · 18% · 28% · **Custom**. When Custom is chosen: "Custom GST rate" 3 %, with helper "Use for special rates like 3% on gold or 0.25% on diamonds."<br>Toggle **Price includes GST**, helper "₹1,100 is the final price at the counter".<br>HSN code 0302, helper "4 to 8 digits — fills in for most packed products." |
| **6 BUY settings** | `3582:72459` (modal `3297:39599`) | Header "BUY settings · Kaju Katli · Live on BUY".<br>**How customers order on BUY** (Min. 500 g):<br>• Quick quantity chips 500 g · 1 kg · 2 kg, plus "Enter quantity kg".<br>• Toggle **Allow custom quantity**.<br>**Variants on BUY** "6 of 8 live", with a **Choose variants** button and status chips "6 live · 1 turned off · 1 needs stock".<br>**Needed to go live · All 5 done**, a checklist: Product name · MRP / Rate · Product photo (Change) · Stock in hand · Category, each tagged "Needed for BUY".<br>Footer secondary button: **Back**. |
| **7 Product added (toast)** | `3475:67820` (toast `3568:65597`) | "Product added · Kaju Katli is now live on your BUY store". Bottom-left, using `--content-left`. Use the shared `Toast`. |
| **7b Product added (pop-up)** | `3951:88344` (pop-up `3951:88985`) | Illustration, "Product added", "Kaju Katli is ready to sell".<br>A "Live on your BUY store · Customers can order it online now" row with **Share**.<br>A "Print barcode label · For the shelf or the packet" row.<br>Buttons **Add another product · View product**. |

**Which "added" screen to show**
- Show **7b** on Save when Feature on BUY is on.
- Show only the **toast** for a quick save with BUY off.
- "Add another product" resets the modal to 1z.

**BUY colour.** BUY red is for accents only: the toggle, the BUY step pill and the live chips. **Buttons stay navy.**

---

## 8. Remove

- `stock/VendorPicker.tsx` and every vendor field and row in `stock/BatchPopup.tsx`, `stock/BulkPopups.tsx`, `stock/data.ts`, `stock/parts.tsx` and `stock/StockTab.tsx`.
- `finish/PurchaseOrderFlow.tsx` and `finish/po.css`. Today **Save product** in `Products.tsx` goes into a `phase === 'po'` purchase-order step before the toast. Replace that step so Save goes straight to **7b** or **7** (see §7). Nothing else imports these files.
- The `stock` step and the old "Feature on BUY" step in `STEPS`.
- Description in Basic details (it moves to More details).
- The Fresh Silver Pomfret example data.
- No dues, credit or "Pay later" anywhere. No bank account numbers.

## 9. Out of scope

- The Products list, product overview, Print barcode label (07e…), Add new stock from Products (07f/07k) and "Feature all on BUY" (07o). Do not touch these unless they break.
- Mobile screens.
- Any real scanner, upload or API. Everything stays local state with fake data.

## 10. Click map

```
Products › Add product ─────────► 1z (empty, Name focused)
  Stock field ─(no variants)────► Add stock 1z2/1c ─ "Add batch-wise stock" ─► Batch-wise 1z3/1z4
                                                         └ Switch to single stock ─► 4h (if ≥2 batches)
  Stock field ─(variants)───────► Stock panel 4b ─ tick rows ─► 4c ─► 4f Purchase price / 4g Add stock
                                    row › ─► that variant's batches (layout of 4) ─► 4d Add / 4e Edit batch
  Category field ───────────────► 1a Select category ─► 1b Sub-category
  Add barcode card ─────────────► 1z5 ─scan/type─► 1z6 | duplicate ─► 1z7 ; Save ─► 1z8
  Continue scanning (variants) ─► 3e/3f
  Add more photos / "6 images" ─► 3g ; Variant photos card ─► 3h ─select─► 3h2
Discounts ─ Regular 2a / Bulk 2 ; with variants 2c ─► 2d (per variant) ; errors 2e ; bulk 2f
Variants  ─ 3a ─► 3a1 ─► 3a1b ─► 3a2 ─ Generate ─► 3 ─ select ─► 3b ─► 3c MRP / 3d Delete / 3e Barcode / 3h Image
More details ─ Product Info 5 | Tax 5b
BUY settings 6 ─ Save product ─► 7b pop-up (BUY on) or 7 toast
Feature on BUY toggle (steps column) ─ on/off at any time
```

## 11. Checklist before you report done

- [ ] Every frame in §3–§7 is copied from its Figma node, with assets localised to `public/figma/` and no `figma.com/api/mcp/asset` URLs left in the code.
- [ ] The steps list has 5 steps, with live subtitles and the Feature on BUY card at the bottom.
- [ ] Stock is a button-field. The pop-ups work for products without variants, and the panel with back arrow works for products with variants.
- [ ] Purchase price above MRP shows the red helper. Batch totals and ranges update.
- [ ] Discount variant mode shows ranges, per-variant edits, Reset, and the error for "more than lowest MRP".
- [ ] Variants: chip input (Enter / comma / Backspace), live preview count, Generate, bulk bar and all bulk pop-ups.
- [ ] Barcode pop-ups cover the waiting, scanned and duplicate states, plus Generate.
- [ ] No vendor code is left (`grep -ri vendor src/screens/products` returns nothing).
- [ ] Pop-ups use `PopupFooter` (Esc hint + buttons, 10/20 padding, 14px text) and `pop-in`/`pop-out`. Tabs use `tab-in`. Rows use `row-in`.
- [ ] Dotted dividers (#E4E4E4, dash 8/8) for table rows, never solid lines.
- [ ] `npm run build` passes. Check at 1440×1024, 1440×730, 1868×970 and 2560×1300.
- [ ] Report back with screenshots of 1z, 1c, 1z4, 1z7, 2d, 3a1b, 3h2, 4b, 4h, 5b, 6 and 7b.

## 12. Open questions (ask the user, do not guess)

1. Single product batches: §5.2 uses the pop-up, and frame 4 (the panel) is kept only for a variant's batches. Confirm this.
2. 3h / 3h2 show a cookware example while the rest of the flow uses Kaju Katli. Keep it as Figma has it?
3. When Save is pressed with BUY on, which comes first: the 7b pop-up, or the toast followed by the pop-up?

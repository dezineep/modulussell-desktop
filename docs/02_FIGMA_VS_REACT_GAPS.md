# 02 · Figma vs React: what is designed but not built

Compared on **18 Dec 2026**: Figma desktop page "Sell Web App Version" against `src/` (a full code read plus greps).
Figma ids are `node-id`s on file `FBuShw2V6BDtlsMePanuS7` (link: `…?node-id=3465-62413`).

**Legend**
- **MISSING**: the screen or feature is not in the code.
- **WRONG**: it exists, but doesn't match Figma or the rules.
- **VERIFY**: the audit didn't check it closely. Open both and compare.

Work top to bottom: **P0** bugs and rule breaks, **P1** core billing flow, **P2** other screens, **P3** whole new areas.

---

## P0 · Global fixes (small, touch many files)

| # | Status | What | Where in code |
|---|---|---|---|
| 1 | WRONG | Channel labels must read **"Online (BUY)"** and **"Offline (Counter)"** (98 texts renamed in Figma). Table "Cell · Channel" tags stay short "Online"/"Offline". | `orders/OrdersViews.tsx:33-35`, any other "Counter" / "BUY online" text |
| 2 | WRONG | **Masked bank account** "HDFC •••• 7845" and "Bank account verified". Sell only has a UPI ID: show e.g. "sharmastore@okhdfcbank". | `components/notificationsState.ts:94,126,127` |
| 3 | WRONG | **Three different checkboxes.** Make one house `Checkbox` (rounded square, navy fill + white tick, grey border off) and use it everywhere. | `OrdersViews.tsx:121`, `addproduct/parts/fields.tsx:124`, `addproduct/stock/parts.tsx:124`, `ProductViews.tsx:504` |
| 4 | WRONG | **Four different radios.** Make one house `Radio`: off = 1px #878787 ring; on = 1.5px navy ring + navy dot. | checkout/parts, QuickBillModal, CancelBillsPopup, stock/parts |
| 5 | WRONG | **Pop-up button sizes.** First-layer pop-up = **16/32 · 16px**. Pop-up over a pop-up = **10/20 · 14px**. HANDOFF 17 Dec says 10/20 for all, which is wrong. | `ui/PopupFooter`, every pop-up footer |
| 6 | WRONG | **Solid row dividers.** Row separators must be dotted #E4E4E4, dash 8/8. | `NewBill.tsx:114,123`, other `border-t border-[#ededed]` |
| 7 | WRONG | The "FREE · 8 days left" chip does nothing. It should open the plans pop-up (01b, section 22). The indentation around it is also broken. | `TopBar.tsx:59-74` |
| 8 | WRONG | Sidebar **Scan item** and **Quick bill** only open New Order. They should open the scanner and Quick bill directly. | `Sidebar.tsx:234-247` |
| 9 | WRONG | The sidebar **store card** is not clickable. It should open 01a Switch store (see P2 Home). | `Sidebar.tsx:125-167,270-272` |

---

## P1 · New bill, scanner, Quick bill, checkout

**Figma sections:**
- 02 New bill `3465:62413`
- 03 Scanner `3465:62414`
- 04 Quick bill `3465:62415`
- 05 Checkout `3465:62416`

| Status | Figma frame | What to build |
|---|---|---|
| MISSING | New Order header, "Btn · New product" (11 headers in 3465:62413) | Navy **"+ New product"** button beside Close, in an "Actions" group with an 8px gap. It opens Add product 1z (first-time / empty). |
| MISSING | **03x Clear bill** `5494:127416` (modal `5494:128579`) | Closing New Order (X / Esc) **with items in the bill** opens "Clear this bill?". Body: "8 items worth ₹1,715 … can't be undone". Buttons: **Keep billing** (navy outline) and **Clear bill** (red, `5494:128586`). Both 10/20 · 14px, because this is a pop-up over a pop-up. |
| WRONG | Empty / items footer | Figma has **Quick bill** in the bottom pill even when items are added. The code shows it only when the cart is empty (`NewBill.tsx:111-126`). The Quick bill icon is the same size as the Scan icon. |
| VERIFY | 03p search variants, 03v add by amount, 03m/n/o variant picker | Compare with `ChooseOption` / `EnterQuantity` / Bill items popover. |
| WRONG | Scanner 03f / 03f1 / 03f2 / 03g (`3272:37325`, `3281:38173`, `3281:38864`, `4742:107538`, `4851:110515`) | The modal is **880 wide**, padding 24, gap 16 (the code has 520). The hero status is one line. |
| MISSING | Scanner **List / Grid** switch + **03f-grid** `5494:125695` | Switch in the "Added to bill" label row, List active by default. Grid: tiles 192 wide, white, #E4E4E4 border, r16, padding 16, image 80px, wrapping (4 per row). |
| WRONG | 03g "Inline · New product found" card | Padding 16, gap 16, illustration scaled to the content height. **Add new product** must open Add product with the barcode filled in. Today it only does `go('products')`. |
| MISSING | 03g2 loose weight | Scanner state for loose / by-weight items. |
| WRONG | Quick bill 03i–03l, 03i2 cash | Figma: Quick bill is laid out **like the full-screen Checkout** (same payment section style). The code has an 880px `Modal` (`QuickBillModal.tsx:225`). Rebuild it from the Checkout page parts. |
| MISSING | Quick bill keyboard shortcut | The calculator ↔ number pad toggle shows its **shortcut (Alt+C)** as a Kbd hint, and the key works. There is no `altKey` handling today. |
| MISSING | 03i2 cash | Quick bill cash state with the notes counter. |
| WRONG | Checkout payment chips (ref `5322:120572`) | Payment method is a **chip row** (Cash / UPI / Card / More). Selected = lavender fill, no stroke; others white with a border. The code uses radio rows (`checkout/PaymentColumn.tsx:9-16`). |
| MISSING | 03d-1 notes counted, 03d2 card | Cash notes counter (type the count of each note, minimal +/– with Hugeicons, "(optional)" in brackets). Card state. |
| VERIFY | 03q charges, 03r discount, 03s delivery charge | Checkout add-charges / discount / delivery-charge pop-ups. The audit found none in `checkout/`. |
| VERIFY | 03v all items, 03w add by amount (checkout) | — |

---

## P2 · Existing screens that are incomplete

### Home (`3465:62412`)
| Status | Frame | What |
|---|---|---|
| MISSING | 01a Switch store, 01b Switching | Store switcher pop-up from the sidebar store card, then the switching state. |
| VERIFY | 01, 02 Calculator | The calculator popover exists. Check the keyboard-shortcut labels match Figma. |

### Orders (`3465:62417` Online, `3465:62418` Offline)
| Status | Frame | What |
|---|---|---|
| OK | 05–05e, 06–06f | Built. |
| MISSING | Online/Offline segmented control (ref `5316:121414`) | Check the code's switch matches this component on all Orders frames. |
| DONE | 06g Options menu (Edit order / Return items / Cancel order) | Shared `OrderOptions` in the Order details, Checkout Bill paid and Quick bill Bill paid headers: O opens, ↑ ↓ move, Enter picks, Esc closes the menu only. Each flow ends in a toast and returns to the pop-up underneath. |
| DONE | 06h Edit order, 06i collect dropdown, 06j Scan to pay | `CheckoutFlow` with `edit`: same page titled Edit order; totals end New total · Paid earlier · Collect from customer / Refund to customer. Collect uses the Checkout payment pane ("Collect ₹X by"); a lower total refunds by UPI or Cash (Alt 1 / Alt 2). Esc back to bill. From Bill paid, a saved edit starts a new order with the toast. Orders details has no line items yet, so it edits the Figma demo bill. |
| DONE | 06k Return items | `orders/ReturnItemsPage.tsx`: qty coming back per line (weighed items in 100 g steps), Reason (Alt R), Refund by (Alt 1 / Alt 2), ↑ ↓ item, ← → qty, Enter returns and refunds. Figma's Add back to stock card is left out: the backend doesn't support it. |
| DONE | 06l Cancel this order | `orders/CancelPopup.tsx` `CancelPopup`, shared with 06f Cancel N bills: ← → reason, ↑ ↓ refund by, Ctrl Enter cancel and refund, Esc keep. From Bill paid it then starts a new order with the toast. Keys sit next to the section titles. Not yet in Figma: the key caps beside Reason and Refund by. |
| WRONG | Date picker button | Does nothing. |

### Products (`3465:62420`) and Add product (`3465:62421`–`3465:62424`)
| Status | Frame | What |
|---|---|---|
| VERIFY | 07s / 07t / 07u Healthy / Running low / Out of stock | Filtered lists from the stock summary chips. |
| VERIFY | 07q rows selected, 07m/n category filter, 07o feature on BUY | Built as SelectionBar / CategoryFilterModal / FeatureAllModal. Compare visually. |
| DONE 19 Dec | Bill lines (New Order): bill 400px wide; line = image centred · left column name → 8px → one Badge per option (S / Maroon / Pique Cotton) + “₹ each” · right column stepper → total. Add item by amount: hints on their own row, buttons below (fit the pop-up). Alt C now also removes the box outline when nothing else is selected; / or typing returns to the product box. → past the last open box crosses to the bill (← back); hints read “Alt B or → Bill”. Figma 03 bill lines updated to match. |
| DONE 19 Dec | New Order: “New product · Alt P” pill in the top bar and an “Add “…” as new product” button when a search finds nothing; the Add product sheet opens over New Order with the typed name filled in. Clickable key hints are one shared `KbdHint onClick`; clear actions (✕, Esc, Alt C) share one code path; all New Order spacing snapped to 4/8/16/24/32. |
| DONE 18 Dec | Bill keyboard mode (Alt B): picked line gets the navy outline, product highlight goes away; ↑↓ move, Enter / + one more, − one less, Del remove, Esc / ← back to products (cursor returns to the box). |
| DONE 18 Dec | Test catalogue: 100 more grocery products (`newbill/catalogue.ts`: packs, sizes → variants, flavour × size, loose per kg; some low / out of stock) over 11 category chips; the chip row scrolls sideways. Toast is always bottom-left (built into the shared Toast; New Order sits it above the key hints). Hints show Ctrl Enter for checkout / received (F9 still works). |
| DONE 18 Dec | Hold (03t / 03u, mobile H2 / H3 / O12r): "N orders on hold · Resume · ₹…" row (pause-circle, Alt O) on New Order's bill panel and under the receipt on Bill paid (Checkout and Quick bill). Orders on hold pop-up: ↑↓ move, Enter resume, Del delete. Resuming while a bill is open parks that bill instead of losing it. New Order resets fully after New order / Hold. |
| DONE 18 Dec | Select payment method (03e 5326:119264): More / Alt 4 in Checkout and Quick bill opens the pop-up. Single tab: ↑↓ Enter picks a UPI ID, Card or Cash. Split tab: progress card, ₹ boxes for UPI QR / Card / Cash, Pay later coming soon, Ctrl Enter uses the split; the pane then shows Split › with the parts and Change. Old split column and inline QR step removed. Select customer: ↑↓ moves the pick, Figma avatar / add-customer icons, no duplicate of the chosen customer. Ctrl+key no longer also fires the bare key (Quick bill Ctrl Enter kept closing Bill paid). |
| DONE 18 Dec | Checkout 03c keys: Cancel bill Alt X (03x, Esc returns to checkout), 3 items + All items Alt I, Add items Alt M, Scan & add F4, Customer Alt U, Add charge Alt R, Add discount Alt K, Billed by Alt S; payment tabs Alt 1–4, Hold Alt H, Received F9 / Ctrl Enter (shared PaymentPane, also Quick bill: Alt C/U/N/S). Scanner 03f: 1040×720, two-column scanned cards with Qty Input, Alt V, F9 checkout. Enter Quantity ₹ Rupees unit. By amount: ↑↓ quantity, full-size buttons. Every stepper is the global Qty Input. Dead code removed and `noUnusedLocals` on. |
| DONE 18 Dec | Offers · Create offer (Figma 14 4222:63591 + 14b–14g): name, rules (up to 3, OR between, edit/delete, Add rule pop-up with Cart total / Delivery distance / Item quantity toggles), What customers get (Waive delivery picks directly; Percentage / Flat / Free item open only that option's pop-up, card shows the set value), Where chips, validity & usage limit, How rules work pop-up. Publish adds the offer to the list. Edit offer still a toast. |
| DONE 18 Dec | Count notes matches Figma 5475:128826 (₹500–₹10, header + Clear, flat − [48×32 count box] +, "= ₹X" line, N notes / Total, green Give back panel with which notes to use). Checkout "Add more items" opens the picker titled Add more items; closing returns to checkout without the Clear bill warning. Sell Premium text 14/16px. |
| DONE 18 Dec | 04b Bill paid restyled to the updated Figma (3233:37808): bordered Paid card (5300:120935) + Customer on the left, bill summary card on the right; old printed-receipt look removed. Same pop-up after Quick bill Received (summary shows amount + note). Tile + button is a pill like Figma 3208:33810 (48×40, not a circle); stepper (3208:33769) px16. Product tags read "N variants" instead of sizes. |
| DONE 18 Dec | New bill tile/list actions: + button, stepper and weight pill use `lg` (40px tall, 24px icons, 20px qty); grid no longer uses `compact` (0.8× scale); shared pill reserves its 2×3px shadow (mr-2 mb-3) so steppers are never clipped in scroll areas or pop-ups. OPEN: Figma tile steppers still the 26px version. |
| DONE 18 Dec | Product images are always square: New bill tiles 1:1 (Figma tile images 200×200 in all 9 Pick-items frames). Every Add Product photo upload (Basic details, Product images, Variant photos) opens the shared Crop photo pop-up (`components/ui/SquareCrop.tsx`: drag, zoom, 800×800 output, one photo at a time). OPEN: crop pop-up has no Figma frame yet. |
| DONE 18 Dec | New bill: product grid 7→5 columns (Figma tiles 138→200px in all 9 Pick-items frames; image 144, tags 11, name 15, price 14). Single size-list products (Masti Dahi, Milk…) open the variant-rows sheet like mobile VS1–VS5; 03a option pop-up stays for multi-group (Chocolate). Quick bill: Received opens 04b Bill paid with amount + note; Amount box shows focus only when no other field has it; cash pills round up (₹45 → ₹50/₹100/₹500); note counts typeable. Clear bill + scanner New product found use shared full-size Buttons. Header global search removed. Sell Premium text sizes +1 step. |
| DONE 18 Dec | Pick variants (4962:111827, 4965:113845): "In bill · N" chip filters to picked variants; reopened subtitle "N variants in bill · change or add more" |
| DONE 18 Dec | Top bar (3258:66917): FREE badge, Help (headset), Notifications and avatar are always shown; title, subtitle, back, search and calculator change per screen. Sidebar (3258:67423, rails 3811:102369/102830): Delivery and Help rows removed; Delivery page highlights BUY Store. OPEN: Delivery has no entry point except the Reports alert |
| DONE 18 Dec | Stock overview 07r is now the centred 560 modal from Figma 5426:128120 (was a right-side panel). SearchField (12 search boxes) and TextField (Delivery zone, Quick bill note, store helpline) moved to components/ui/Field |
| DONE 18 Dec | Shared Checkbox (5337:117229/117166/117084) and BulkBar (5337:117854) in components/ui, used by Products, Orders, Add product, Add stock, Print barcode; one trash icon; Feature All toggle removed from Products |
| DONE 18 Dec | Add product 1z–7b (sections 10–13) | Rebuilt against Figma: shell, Basic details + states, Add stock / Batch-wise / Add barcode / category pop-ups, Discounts 2–2f, Variants 3a–3h2 (incl. 3h2), Stock panel 4–4h, More details 5/5b, BUY settings 6, Product added 7/7b. Vendors and PO flow removed (vendor picker moved to `expenses/vendors.tsx`). Off-scale Figma spacing rounded to 4/8/16/24. |
| VERIFY | Add product 3c, 3d, 3g, 3h/3h2, 4–4h, 2c–2f | Built but not yet clicked through in the browser. Variant row › has no target (no variant detail screen in Figma). Variant purchase price per variant not in data. |
| DONE 18 Dec | 1z first-time (empty) | Built. Still to wire: New Order "+ New product" button opening it. |
| DONE 18 Dec | New Order full screen 03a/03h/03 grid/03n/03n-grid/03s/03x + 03b qty chips | Keyboard first: 4 find boxes (variant filters), list/grid with highlighted row, bill panel (Alt B, Del), F2/F4/F8 global (Ctrl+N removed), Alt A/X/P/V/H, F9 / Ctrl+Enter, ? list. Enter quantity shows the product's Quick quantity chips (Alt 1–5); chips now set in Add product · More details. Checkout is full screen (no sidebar). Still to do: Checkout 03c Alt keys, Quick bill 03i–03l keys, Scanner 03f* restyle, Rupees unit in 03b. |

### Customers (`3465:62427`)
| Status | Frame | What |
|---|---|---|
| MISSING | **18a Add new customer** `5496:126171` (modal `5496:126499`) | Opened by **New Customer** (no onClick today, `Customers.tsx:86-89`) and the sidebar "+ Add customer" (`useAddIntent('customers')`). Fields: Phone number *, Customer type (Individual / Business), Customer name *. Then "More details (optional)" with chips **+ Address**, **+ Tags**, **+ GST & PAN**, and the helper "Add these later from the customer's profile too". Buttons: Cancel / Save customer (16/32). |
| MISSING | 18a2 Address `5497:126328` | Modal widens to 640. Row 1: Shop no./Building + Road/Area/Colony. Row 2: Pincode, City, State. No Landmark. "Remove" goes back to 18a. |
| MISSING | 18a3 Tags `5497:126977` | Wholesale (selected), Regular, + Add tag. |
| MISSING | 18a4 GST & PAN `5497:127614` | Business selected; "Business name *", GST, PAN. |
| WRONG | Customer rows / details contact | Collapsed contact row: phone + address, icons **pg-icon/location-01** (`5496:55393`) and call, grey #6B6B6B at 16px (rows `5489:126455` …). The code always shows a full Phone / Saved Address block. No Call button on desktop. |
| MISSING | **Credit dues** in the customer pop-up (18b/18c/18d) | "Card · Credit due": due in red, overdue badge, **Send reminder** (WhatsApp), **Record payment** (icon `pg-icon/rupee-add` `5218:71591`), a limit bar and a "Change" link. |
| MISSING | 18e **Dues** tab | Third tab after Insights / Orders. Ledger columns: Date, Entry, Credit given, Paid back, Balance due. A payment clears the oldest bill first. |
| MISSING | 18f **Record payment** (frame 18f, modal `5443:128442`) | Amount + quick-amount chips; Paid by Cash / UPI / Card tiles (chip style like checkout: selected lavender, no stroke); date; note; WhatsApp receipt; "After payment" summary (no green background). Buttons 16/32, Cancel with a navy stroke. |
| MISSING | 18g Credit settings `5449:128177` | Credit limit (default ₹5,000; chips 2k / 5k / 10k / No limit), settlement day of month (day grid), WhatsApp reminder 2 days before. |

> `GEMINI.md` and `BUILD_NOTES.md` say "never add dues / credit". **That is out of date.** Dues are approved in the
> customer flow. They are still **not** allowed at checkout ("pay later").

### Offers (`3465:62426`)
| Status | Frame | What |
|---|---|---|
| MISSING | **14 Create offer** and 14b–14g | Today Create and Edit only show a "not built" toast (`Offers.tsx:4,72-73`). Build a two-column flat form:<br>- Left: Offer name; **When should this apply?** as rule tiles (4 per row, "Rule N", OR pill, pencil + red trash, dashed "+ Add rule"); **Offer action** shown as clear action cards (users were missing it).<br>- Right (420): **Where should this apply?** (BUY website / Takeaway / Dine in); **Limits** (validity + usage).<br>Pop-ups: 14c Add rule, 14d Item quantity (all products only), 14e Percentage, 14f Free item (960w picker). 14g is the filled state. |

### Expenses (`3465:62428`, `3465:62429`)
| Status | Frame | What |
|---|---|---|
| VERIFY | 19, 19a–19n, 19o | Mostly built. Compare the 19o frame and button sizes (16/32). |

### Reports (`3465:62430`)
| Status | Frame | What |
|---|---|---|
| MISSING | 20d **Profit** tab | The code has Overview · Sales · Products only. |
| VERIFY | 20c Products | The Low stock and Out of stock cards link "View stock" to the Products stock overview (07r). They have no "This month" dropdown. |

### BUY Store & Delivery (`3465:62425`)
| Status | Frame | What |
|---|---|---|
| VERIFY | 09, 09a–09d, 10, 11, 12 | Built (first-time page, CreateStore, BuyStoreManage, Delivery, AddDeliveryZoneModal). Delivery settings sit **inside BUY settings**. BUY red for accents only: buttons stay navy, and the success field is fully green. |

---

## P3 · Whole areas not started

| Area | Figma | Contents |
|---|---|---|
| **Settings** | 20 Settings `3465:62431` | 15 Store info (15a–15e), 16 Team (16a Add member, 16b Compare roles, 16c/16d Manager permissions: 19 toggles in 7 groups), 17 Payments (Razorpay connect, UPI IDs), 18 Settings hub, 18a Print & bill, 18b Barcode stickers, 18c Order settings, 18d Help, 18e–18e12 Label design, 18f/18f2 Notifications, 18g/18g2 Printers, 18h/18h2 Learn. Sidebar has **no Settings row**; reach it from the avatar / top bar, as in Figma. The `help` route is a placeholder today. |
| **Subscription** | 22 Subscription `3626:72184` | 22a Welcome (14-day free access), 22b Free access ended, 01b plan pop-ups (01b–01b-5: Pro / Max / Ultra, Monthly / Yearly), 22e–22g Plan & billing + switch sheets, 22i Payment successful, 22j Payment failed. **Light** style, navy CTA, flat illustration. |
| **Notifications** | 23 `3852:83716` | N1–N3 are built as the TopBar popover. Compare visually. |

---

## How to keep this file useful
- When you build an item, delete its row (or mark it **DONE** with the date).
- When the designer adds a Figma change, add a row with: frame code, name, node id, and one line on what changed.

## Built 18 Dec 2026
- Pick items (3465:62413): 03v Add item by amount, 03x Clear this bill?, 03m–03o variant picker, 03p search shows variants, New product button.
- Quick bill (3465:62415): now a full page (03i/03i2/03j/03l full-screen frames): keypad + customer + note + billed by on the left; Cash / UPI / Card / More chips on the right with QR, cash change and Count notes. Sidebar "Quick bill" opens it directly. 03k dropdown replaced by the "More" list, as in the full-screen frames.
- Home (3157:29510): "My profit this month" card; calculator icon removed from the top bar. Sidebar store card chevron (3258:67479).
- Scanner (3465:62414): 03f / 03f1 / 03f-grid layout, 880 wide: status + typed barcode on top, scanned list or grid, "Continue to checkout · ₹X". Sidebar Scan item and Quick bill open directly, without New Order behind (newbill/direct.ts).
- Checkout (3465:62416) 03c/03d/03d2 new style: item list with steppers + Show all / Add more / Scan & add, customer, totals card, Billed By; right column is the shared PaymentPane (QuickBillModal.tsx), Split payment sits under More. Checkout now uses the real cart.
- Checkout 03q Additional charges, 03r Discount (₹/%, None/₹20/₹50/Round off), 03t Hold toast with Undo, 03u Orders on hold (footer button, Resume, Delete). Held bills keep items only, not charges or discount.
- Scanner 03f2 not connected: modal hugs its content (Figma spacer hidden too).
- Checkout 03v All items pop-up (Show all opens it; Add by amount inside) and 03d-1 notes counted ("Received ₹X · give back ₹Y").
- Removed 03a Choose option pop-up (React ChooseOptionModal.tsx and Figma frame 3233:34784). Every option product opens the variant picker; multi-group products get one variant per combination. Variant picker list height stays fixed while filtering (Figma 03n now 764 like 03m).
- Cash pane: Enter amount / Count notes switch merged. One amount field + quick chips, then a "Count notes" row collapsed by default; counting fills the amount. Figma 03d, 03d-1, 03i, 03i2, 03j, 03k, 03l updated.
- Online orders table: Payment column (Paid · Razorpay UPI / Cash on delivery · Collect ₹X or Cash collected). Figma 05 and 05c updated.
- Reports 20d Profit tab (ProfitTab.tsx): profit hero, rank, daily shop cost, to avoid loss, a usual day, profit goal (stepper + chips, live "Sell ₹X a day"), numbers-safe note. Home "See profit details" opens Reports on Profit (reports/openTab.ts).
- **Select customer pop-up (03y / 03y1 / 03y2 / 03y3, Figma 5583:56439 · 57435 · 58421 · 59423; mobile C8/C8b/C8c 4994:57360 etc.)**: built: `newbill/SelectCustomerModal.tsx` + shared `CustomerRow`; opens from Customer card "Change ›" in Checkout and Quick bill. Default list, picked (Unselect/Done), reopened ("Selected for this bill" on top), no match (illustration + Add as new customer). `Radio` moved to `parts.tsx`. Not yet: real Add-new customer form (adds "New customer" placeholder).
| Keyboard / mouse mode | React only: Ctrl / (⌘ / on Mac) anywhere switches modes; mouse mode hides every key cap and hint bar ([data-kbd]), shortcuts keep working, choice saved; toast confirms. Shortcuts list shows the row. Figma: no mouse-mode frames yet. |
| Deselect in product box | Outlined product search box (empty or typed, before ✕) shows an “Alt C Deselect” key cap (clickable); one press drops the outline and the row highlight and keeps the text; / or typing comes back. Figma 03 product boxes show it. |
| Add item by amount keys | ↑ ↓ move Amount → Quantity → Item name; the stepper gets a navy 2px outline and + / → add one, − / ← remove one. Hints: ↑↓ Move · +− Quantity. Deselected product box shows a “/ Search” key cap. |
| Plain B to bill | With no box selected (Alt C), plain B opens the bill; footer hint, bill header and “more below” chip show B instead of Alt B. Alt B still works while typing. |
| Product search order | 1 letter: only names starting with it. 2+ letters: names starting with it first, then names with a later word starting with it; never mid-word matches. |
| One search box | The 4 boxes became one: “polo, s, maroon” — first part finds the product (a comma picks the best match), each later part narrows its options in any order (exact option name wins, else word start). Placeholder and a light ghost (“e.g. S, Forest Green”) teach the syntax; Esc drops options, then text. Tab / ← → box keys removed; → at the end of the text goes to the bill. Figma 02 frames updated to one box. |
| Category chips by keyboard | Alt [ / Alt ] step to the previous / next chip (wraps) while the cursor stays in search; selected chip scrolls into view; “Alt [ ] Category” hint beside the chips. Figma: hint not added yet. |
| Tab ⇄ bill | Tab switches products ⇄ bill both ways (replaces Alt B / → / ← / plain B as the taught key; Alt B still goes in, Esc still comes back). All “Go to bill”, “Back to products”, “more items below” and footer hints show Tab. Figma 02 hints updated. |
| New product = Alt + | Alt P was caught by a Mac app before Chrome, so New product moved to Alt + (the +/= key or numpad +; Mac ⌥= reads by physical key). Header pill, no-match button, footer hint, shortcuts list and Figma 02 all show Alt +. |
| One selection in New Order | The search box holds the selection first (outlined, no row highlighted); ↓ moves it onto the rows, ↑ above the top row hands it back; Esc from a row returns to the box. Enter in the box adds a lone match, else steps to the first row. |
| Arrow keys in Add product | ↑ ↓ move between fields by screen position (same column first, closest left edge): shared `components/ui/arrowFields.ts` (`moveByArrow`) on the Add product workspace. |
| Alt + app-wide | Alt + opens Add product from any page (goes to Products, opens the pop-up) unless a pop-up is open (`data-overlay` / `aria-modal`); Products’ old N key replaced. New Order keeps its own (prefills the typed name). Header: New product sits next to By amount (Figma too). |
| Add product keys | Ctrl Enter saves, Alt [ / Alt ] previous / next section; hints in the footer beside the helper text. Figma: footer hints not added yet. |
| Mac key labels | `components/platform.ts` detects Mac/iPad: every key cap (shared Kbd) and hint text show ⌘ for Ctrl and ⌥ for Alt (lone glyph drawn 12px system font). Handlers already accept ⌘ for Ctrl and read ⌥ letters by physical key. Figma shows Windows labels. |
| Pick from stock (batches) | Figma 03k / 03k2 (5659:55760, 5659:56641). 70 of 134 products have batch-wise stock (`Batch` in `newbill/data.ts`): all 18 clothing products, batched per variant with no expiry ("No expiry"; oldest batch billed first), plus 52 groceries. Rows show a "N batches" pill in Stock; the selected row shows Space. Space or the pill opens `order/BatchModal.tsx`: ↑↓ batch, + − qty (capped at the batch stock), Enter adds; loose items weigh from the picked batch. Each batch line is its own cart key `line@B-1187` with the batch's MRP and price, and the bill line shows the batch no. Without the pop-up, billing takes the oldest expiry first. Not built: mobile, the scanner and Quick bill don't pick batches, and stock isn't deducted per batch. |
| ← → change quantity | New Order list: with a row selected, → / ← add or take one (same as + −); grid keeps ← → for moving between tiles. Add item by amount (on Quantity) and Pick from stock (on a batch) do the same; Enter quantity (loose items) steps 100 g, or ₹10 in Rupees. Bill lines (Tab) do the same. |
| Checkout key | Stays Ctrl Enter (F9 too): plain Enter is for adding products, so it can't also check out. Checkout: Enter still marks received when no box has the cursor; New Order's search box no longer keeps the cursor behind Checkout. Batch pills sit in a fixed column after a 48 px stock number. |
| Pick from stock / Print bill keys | Pick from stock: Enter adds one more from the picked batch (never closes); Ctrl Enter adds to bill; loose items keep Enter = Weigh. Print bill (Checkout and Orders): ↑ ↓ walk the five options and pick the one they land on; Ctrl Enter saves and prints. |
| Select payment method keys | Tab (only) switches Single ⇄ Split; ↑ ↓ move rows in Single and the UPI / Card / Cash boxes in Split; pop-up 640 wide. Tab switcher has no browser focus ring. Pop-up footer hints wrap to a second line instead of running under the buttons (all pop-ups). |

## 19 Dec 2026 · checkout / scanner / controls pass
- Radio and Checkbox are single shared primitives (`components/ui/Radio.tsx`, `components/ui/Checkbox.tsx`) drawn to Figma Radio 3275:38455/38471 and Checkbox 3757:82523/82533 (24×22). All local copies now re-export them.
- Select payment method pop-up portals to the Checkout page so its overlay covers the whole window. "Money goes to … Change" shows Alt 4.
- Checkout items: ↑ ↓ select a bill line, + − change its qty (hint next to "Items").
- Billed By field border lightened to 1px #e4e4e4 (same as the Customer row).
- Variant chips (Tag, Badge, batches pill) enlarged to 24px / 12px Medium with stronger colours. This is a React-only deviation from Figma's 20px / 10px.
- Scanner: grid view removed. The list is now the New Order table row (# · item · variant · price · In bill), with a "Search more products" secondary button (Alt F).
- New Order search: Esc cap (Clear / Clear options) and Alt C Deselect show while focused, and the gap to the help text is 4px.
- Bill paid animation runs at 0.7s (the Figma timeline is 2.5s).
- Collapsed sidebar no longer shows the Help headset (Help lives in the top bar).
- Add new customer: ↑ ↓ move between fields. Alt A, Alt G and Alt C open Address, GST & PAN and Credit.
- NOT in Figma yet: scanner list restyle + Search more button, checkout item selection hint, chip sizes.
- Shortcuts: F2/F4/F8 replaced in every hint by Alt N (New order), Alt S (Scan), Alt Q (Quick bill). F9 shows as Ctrl Enter only. The old F keys still work but are no longer shown. Billed By moved Alt S → Alt Y; scanner Search more uses /. Figma still shows F keys.

- 19 Dec: held orders moved from the bill panel to a header pill "On hold · N" (Alt O, only when N > 0). Orders on hold rows use shared /icons/invoice.svg (Figma pg-icon/invoice-04 5168:53545) and /icons/trash.svg. Placeholder thumb icon doubled (48/96) on a #ebebeb tile with #dcdcdc edge. Figma not yet updated for the header pill.
- 19 Dec: Products keyboard: ↑↓ row highlight (key caps pinned on actions), Enter open, A add stock, B print barcode, N add to bill (opens New Order with the name typed), L copy BUY link, F feature on BUY, X/Space select, Ctrl A select page, ←→ page, / search. Product pop-up: Add to bill button + N/B/A/E keys. Add stock / Print barcode: Enter = next field, last field saves; Add stock 720px wide. Home: ↑↓/PgUp/PgDn/Space/Home/End scroll. New Order search: Esc Clear cap always shown with text; separators ignored in matching; Items total hidden without discount. Figma not updated for these.
- 19 Dec: Orders (Online/Offline) row keys via shared useRowKeys (↑↓ Enter X/Space Ctrl A / Esc), highlighted row = navy outline + X cap. BulkBar actions take an optional key: Online P assign partner, D dispatched; Offline R receipt, C cancel; Esc clears selection. Add product → Variants list: ↑↓/Enter move same field between rows, Alt X tick row, Alt A all, Alt M/T/B/I bulk MRP/Stock/Barcode/Image. Add product Alt 1–5 / Alt [ ] caught in capture phase (works while typing, Mac ⌥).
- 19 Dec: Orders toolbar — search shows / cap; calendar button opens new shared DateRangeModal (components/ui, desktop take on mobile Select Start Date sheet: Start/End segment, big picked date, month+year steppers, day grid, Clear/Today/Next→Apply). Alt C opens it; ←→↑↓ move, PgUp/PgDn month (Shift = year), Enter pick, T today, Ctrl Enter apply. Picked range shows on the button (tinted). Range does not filter rows yet. Not in Figma.
- 19 Dec: DateRangeModal compacted (680 wide, no big picked-date block, 40px steppers/cells, one-line hints, Clear only for an applied range). Orders tabs: Alt 1 Online / Alt 2 Offline with caps (TabSwitcher label now ReactNode). X cap moved inside the row so it is not clipped.
- 19 Dec: Checkout Additional charges — Alt 1–4 pick charge type (caps on chips, works while typing, capture phase), ↑↓ move between Name and Amount. Not browser-tested.
- 19 Dec: Bill lines — option pills + each price on one line (nowrap, pills truncate, price stays whole, full list in title tooltip). Not browser-tested.
- 19 Dec: Select customer — Alt A Add new, Alt X Unselect (caps on buttons).
- 19 Dec: Add customer — ← → switch Individual/Business (from any empty field or non-field focus; caps next to label). TabSwitcher: ← → on a focused tab move to the neighbour tab (all switchers).
- 19 Dec: Checkout left column — By amount button (Alt A) opens AddByAmountModal and returns to checkout. Sidebar — single keys 1–8 open Home…BUY Store (caps on rows, rail tooltips); off while typing, over pop-ups, with modifiers, or on New Order.
- 19 Dec: Sidebar count badges (Orders 4, BUY Store 2) moved onto the icon corner like the collapsed rail, so the 1–8 key caps own the right edge.
- 19 Dec: Sidebar New Order Alt N caps readable (white 20% fill). By-amount lines use the grey product placeholder (old quickBill icon + svg removed). TopBar backKey prop: Esc cap under the back arrow on Checkout and New Order. New Order search: Shift Esc "Clear all" (product + options) shown when Esc would need several presses.
- 19 Dec (2): Fixed double Esc cap on New Order (old absolute cap removed; TopBar cap w-max). Unnamed by-amount lines number themselves (Item, Item 2, Item 3). Bill line rebalanced: 48px photo centred, name / options as one grey line / each-price, stepper over total. Add product: marked as pop-up (data-popup aria-modal) so New Order / Products keys stop stealing its arrows; Alt B toggles Feature on BUY; BUY settings ↑↓ rows, Space toggles custom quantity (now saved to the draft: customQtyOn), Enter jumps to the missing field in Basic details (category/photo open their picker). arrowFields: ← → at text edges move to the field beside; rows matched by centre line. Category picker: arrows move between tiles by position, ← from a row start enters the category rail, ↑↓ there switch category, → back; footer "Enter Enter" double cap fixed. Figma not updated.
- 19 Dec (3): NavyKeys (Kbd.tsx) caps on navy CTAs: New Order Alt N, Add product Alt +, New Customer N. Customers: ↓/Enter from search drops into the list; Alt 1–6 pick filter chips (footer hint). Customer pagination is still static demo, so no ← → paging.
- 19 Dec (4): Picked list rows lose the 2px navy ring, fill only. New shared components/ui/rowStyles.ts (ROW_ON / ROW_HOVER) used by the shared table row (Orders, Offers, Customers, Expenses via OrdersTable) and the Products table; ring also removed from bill lines, search results, batches, scanner, checkout items, print options, BUY settings rows, variant rows. Kept: input focus borders, Products grid-card outline, date-range segment.
- 19 Dec (5): installPopupArrows (arrowFields.ts, mounted in App): arrows move between fields in every pop-up ([aria-modal]/[role=dialog]/[data-popup]) unless a list/picker already used the key; search boxes keep ↑↓. Add stock pop-up marked as dialog. Add customer: Ctrl Enter saves, footer hints (Esc Cancel, ↑↓ Field, Ctrl Enter Save customer) via PopupFooter. Kbd draws ← → ↑ ↓ in the system font 12px (looked like dashes).
- 19 Dec (6): Products bulk bar: Add stock removed (multi-product stock too complex); keys F Feature on BUY, B Print barcodes, Delete key deletes; row F/B/A/L keys pause while rows are ticked.
- 19 Dec (7): Bill footer: Checkout full width with Ctrl Enter caps inside; Hold moved under it as "Hold this bill Alt H" text button (Checkout label was clipped when sharing the row). Batch pill turns white + outline on a picked row. Product overview: "All variants" table (variant, barcode, MRP, selling, purchase, stock) under the cards when >1 variant; no product-code column (no data). Figma synced: 07b2 table, 4 bill footers in section 02, new 18e12b Custom size.
- 19 Dec (8): Sidebar digit caps hidden on the open tab and while a row is hovered/focused (the + took the same spot and clashed).
- 19 Dec (9): Product overview capped to the window height (FIT_MARGIN exported from nav) so the body scrolls at full size instead of FrameBox shrinking the whole pop-up; Edit Product Details uses NavyKeys E (old Kbd wrapped to a second line).
- 19 Dec (10): Products "Add to bill" now adds on arrival in New Order: single item goes into the bill, variants open the variant list, loose items open Enter quantity. Gap: 41 of 54 Products items are missing from the New Order catalog (separate demo data), so those still only prefill the search.
- 19 Dec (11): Print barcode pop-up: "Barcode settings" row now opens Settings › Barcode stickers (Figma 07e row → 18b) instead of the non-Figma two-checkbox dropdown; label preview shows store name / price from saved label design items.
- 19 Dec (12): New Order catalogue now includes every Products item (newbill/fromProducts.ts converts Products data; re-synced whenever the Products list changes, so added/edited/deleted products follow). Items New Order already sold under the same name are kept, not duplicated.
- 19 Dec (13): Enter Quantity: Ctrl ← / Ctrl → step Gram · Kg · Rupees (was Alt G/K/R); "0–9 Type quantity" and "← → 100 g less/more" hints removed (keys still work). Figma pop-up hints not updated yet.
- 19 Dec (14): Checkout / Quick bill payment pane: Received is full width with navy Ctrl Enter caps; Hold is a "Hold this bill · Alt H" text button below (same as New Order bill); separate hint row removed. Figma 03 checkout footers not updated yet.
- 19 Dec (15): Reports rebuilt on mobile Profit/Sales/Expense Analytics data in desktop card style (reports/analytics.tsx): one date range for the page (range card + Change · D → DateRangeModal), all cards summed from one daily ledger. Profit tab: Total net profit + Gross sales / Total expenses / Total purchases tiles + Sale·Purchase·Expense·Profit day bars. Sales tab: Total sale (Returns/Transactions/Avg. order), Sales by staff pop-up, Sales by payment method lines (Cash/Gateway/UPI), daily table. New Expenses tab: Total + Average daily expense, Expenses by category (empty state). Overview reuses SalesTrend/PaymentSplit/ExpenseCategories. Store alert shows UPI ID, not a bank account. Old static LineChart + 2 unused SVGs removed. Still static: Counter vs BUY, Repeat customers, Products tab, and the lower Profit planner cards. Figma desktop Reports not updated.
- 19 Dec (16): Sales by staff pop-up (mobile layout, desktop cards): Net sales summary + ranked seller cards incl. Online orders. Shared DateRangeButton (components/ui) now used by Orders toolbar and Reports. Report line charts are smooth curves with soft fill.
- 19 Dec (17): Reports payment chart = daily stacked bars. PO created pop-up (19o) after saving a stock purchase, built from shared Bill paid parts (PaidCard, ContactBlock, Receipt). Add product sidebar: fill ring per section (key fields only, defaults ignored). Assign delivery partner: up/down choose, Enter assign, Alt A inline add (name + phone, Enter saves + selects). Every page SearchField shows a / cap and / focuses it. Navy key caps draw + as a Hugeicons add icon.
- 19 Dec (18): Shared CloseButton shows an Esc cap (all pop-ups; Store switcher, Plans and Bill details now use it too; orphan sub-close-esc.svg removed). Add product footer buttons carry their keys (Next Alt ], Back Alt [, Save Ctrl Enter); sidebar subtitles stay fixed.
- 19 Dec (19): Add product: after saving stock (pop-up or batch/variant sub-view) keyboard focus moves to Category; SelectField shows a navy border on keyboard focus.
- 19 Dec (20): PopupFooter moves a hint into the footer button with the same label (Button `keys` prop: navy caps on primary, light on secondary) across all pop-ups. Add customer: plain left/right arrows no longer switch type inside a text field; Ctrl + arrows switch it from anywhere.
- 19 Dec (21): Billed By picker (C1e) on Checkout / Quick bill, Alt Y opens it. Product added pop-up (7b) after every save: Create purchase order (opens Stock purchase with the new product), Print barcode, Not now; BUY card only when featured. Barcode Generate = no number until save (backend), card shows green Barcode added + tick (mobile 4635:48241). Crop pop-up also works for Add more photos. Use photo shows its Enter key.
- 19 Dec (22): Shared PickListModal (radio rows, ↑↓ Enter Esc) now drives Billed By and the new Store colour picker (BUY Red / Forest Teal / Sell Navy, with a button preview); the row gets a chevron. Crop pop-up takes an aspect: BUY logo square, banner 3:1. Reports Sales: Sales by staff is a compact row inside Total sale.
- 19 Dec (23): Label design item panels match mobile BC2b–BC2i: Logo (Same as bill / Own logo), Store name (name on sticker 24 chars, Thick letters), Product name (Max lines, Add variant), Barcode (Bar height, Number under bars, no align), Price (Selling / MRP toggles, Incl. of all taxes, Show savings), Best before (words, days after packing, date style); hidden item note (BC2d). Preview follows every option. Barcode stickers page already matched BC1.

### 19 Dec (24): Label design as a sheet, shared controls
- Label design opens as a sheet (ModalShell) over Barcode settings, and straight from Products → Print barcode → Barcode settings.
- Uses the shared Button, TabSwitcher (Content / Label size, Align) and FilterChips (new `wrap` + `after` props). The new shared `components/ui/Stepper.tsx` uses the Qty Input icons and responds to ← → when focused.
- The D-pad is a 3 × 3 grid; spacing is on the 8 / 16 / 24 scale.
- Product images pop-up: centred, Done takes Enter, and Delete all photos asks for confirmation. VarPopup is centred everywhere.
- Mock data moved to data files: `data/team.ts`, `data/stores.ts`, `offers/data.ts`, `reports/data.ts`, `SAMPLE_BILL` in orders/data.ts. 272 unused assets deleted.

### 19 Dec (25): Print labels for many products, BUY check, keys in buttons
- Products → select several → Print barcodes opens the new `PrintLabelsModal`. One row per product with its own copies, copies for all ("Same for all" / "One per item" in stock), Create barcode per row or for all (Alt G), and a label preview, size and Barcode settings. Keys: ↑ ↓ product, ← → copies, Delete removes, Ctrl Enter prints. Based on mobile V11 / V12; no desktop Figma frame yet.
- Selected products → Feature on BUY: if any miss a photo, category or stock, the BUY check sheet (`FeatureAllModal`, mobile PL3) lists them by what they need; the ready ones are featured. Rebuilt on ModalShell + PopupFooter.
- Footer shortcuts now sit inside the buttons on every sheet. PopupFooter matches hints by label prefix, never repeats Esc, and is also used by VarPopup. TabSwitcher tabs use 16px side padding.
- Not built: the profile avatar pop-up (mobile design not located yet).

### 19 Dec (26): Profile pop-up, PO after stock, subscription removed
- Top-bar avatar opens `ProfileMenu` (mobile 3114:20020): name, phone, role, then Share · Edit profile · Log out (with a confirm). ↑ ↓ / Enter / Esc. 16px inset, dotted separators.
- New shared `components/ui/DottedLine.tsx` (#E4E4E4, 8/8). Inline dotted lines in 11 files now use it.
- After stock is added, a toast offers Create purchase order (Alt P), carrying the product, quantity and cost into a new PO.
- Subscription removed for now: FREE · days-left badge, Plan & billing row, SellPremiumModal and its assets.
- Fixed: 46 images built from names at runtime (expense pictures, BUY images, category photos) were deleted by the asset clean-up; restored.
- Add member is now its own shared sheet (`screens/settings/AddMemberModal.tsx`). Team uses it, and Assign delivery partner → Add new delivery partner opens it with Delivery Partner picked. The new partner joins the Team and is selected for the orders.
- Switch store: ↑ ↓ move over the stores and Add a new store, Enter opens.
- Switch store: Alt W opens it from any page (not during a bill or over a pop-up); the key cap replaces the row's arrow.
- Store details is now a full-screen page (`screens/settings/StoreDetailsScreen.tsx`, mobile 2996:25028 + All store types 2996:25971 on one page): business name, how you sell, GSTIN, Razorpay note; every store type (pick up to 5) with search and group chips. `mode="onboarding"` gives the same screen with Continue (Ctrl Enter) and no back button, ready for the onboarding flow. The old small Store details pop-up is gone. Store types live in `storeTypes.ts`, pictures in `public/figma/stype-*.png` (104px).
- Shared `components/ui/SuccessModal.tsx` (tick animation, title, line, optional card, actions with keys). Product added and Stock added (then Create purchase order) both use it.
- Products › Filter by category rebuilt on ModalShell (880 wide) with the shared Tile, groups side by side. C opens it, Alt C clears. `FilterChips` now takes a list for multi-select; `Tile` from CategoryPicker is exported, with an optional tick.
- Already built on desktop, not changed: Store address (3709:32646 / 3709:32858) and Business documents (3710:32998 / 3710:32784).
- First-run onboarding built (`screens/onboarding/Onboarding.tsx`, route `#/welcome`, mobile ON1–ON8 in 3779:33400). Left: the Bill / Get paid / Sell online story panel (glass scenes from ON1). Right: Welcome → mobile number → 6-digit code (auto-verifies) → 1 You → 2 Your store (the shared StoreDetailsScreen, `mode="onboarding"`) → 3 Location (pincode check, sample map, Use current location) → 4 First product (or Skip) → Store ready summary. Keys: Enter / Ctrl Enter continue, Esc back. Log out in the profile menu now goes here. The real map, saving the first product into Products, and Terms links are still to do.
- Demo store sheets (`screens/onboarding/DemoShopModal.tsx`, from the old mobile app; no Figma frame yet): "<store> is ready" with three cards (← → or auto), See my shop in action (Enter) → "Getting your sample shop ready" with three ticks → practice shop on. Maybe later (Esc). Opens after onboarding and from Store Profile › Try a practice shop.

### Onboarding pass 2 (19 Dec 2026)
- Left panel: SELL logo (shared `components/SellLogo.tsx`, also used by the Sidebar) + "by Modulus Seventeen" (no Modulus logo file yet). Hero = Figma Scene 3684:77785 layers, animated per story beat (Bill: shutter up + bill prints · Get paid: card swipe, switch on, ₹ coins · Sell online: parcel ships).
- Feature/summary icons use the expense-category set (3381:52202), bare 40px.
- Store, Location and First product steps use a wide top-aligned column (max 760, old desktop layout); short steps stay centred 440. Store (2) and Location (3) render inline, reusing `StoreDetailsScreen` (mode onboarding + head) and Settings `AddressSubview` (onboarding prop): full address fields + map. Use current location is the shared secondary Button.
- Enter walks fields and presses the CTA on the last one (no Ctrl Enter). Mobile number capped at 10 digits. Ready screen uses the shared SuccessTick. Demo sheet ← → caps sit beside the dots.
- Still open: Figma frames for desktop onboarding and the demo sheets; real map.
- Shift Enter = a step's second button (Skip for now on First product, Use current location on Location). App-wide Alt shortcuts are off during onboarding. Store types: 2 rows inline + See all pop-up; Continue pinned with a frosted fade (StickyCta). Ready: confetti, 14-day free access line, 'Your first wins'.
- Story scene is now 4 beats (Bill · Get paid · Online order · Delivery): a phone with a red-dot 'New BUY order' notification, then a scooter that takes the parcel and rides off. Built in code; not in Figma 3684:77785 yet.
- Scene pass 3: the card is gone; Get paid is now a UPI QR stand (scan line, green tick, ₹ coins). Motion uses springs, squash-and-stretch, anticipation and stagger. The scooter rides out to the right of the shop, never in front of it.
- Story pill: centred above the shop, per-beat icon in a lavender circle, medium weight; the phone shows a red badge, not a second label.
- First product (onboarding) now uses the shared parts/pricing.tsx (MrpUnitRow, CostField, UnitSelect) from main Add Product: MRP + Primary Unit, Purchase Price + Stock; Discount removed.
- Checkout left column: 'All N items' left the action row; it is now a '+N more items · View all N (Alt I)' line under the 3 shown items. Action buttons stay single-line.
- Payment (cash): Alt G jumps to 'Customer gave' (switches to Cash first); key cap shown beside the label.
- Order Options chip shows its O key cap; the duplicate 'O Options' footer hint was removed from both Bill paid sheets.
- Bill paid: shared BillPaidActions; each button carries its key (S Share, D Download, P Print, Enter New order); the footer hint row keeps only Esc Close. Button: icon + keys renders a compact pill.
- Enter quantity: when the amount matches a Quick qty chip, ← → move between chips (else ±100 g); 'Switch qty' hint shows then; chips lost the browser focus ring.
- Bill paid customer card: chevron + C key cap open the customer profile (CustomerDetails, lazy, in a data-popup so Bill paid keys wait). Pop-up key guards now ignore only layers above themselves (Edit order runs inside one).
- Barcode scanner footer: Search more products (/) and Continue to checkout (Ctrl Enter) use Button size md.
- All pop-ups / bottom sheets use medium (md) buttons: Button reads a SheetButtons context set by ModalShell, PopupFooter, newbill Modal, CheckoutFlow Modal and OrderDetailsFlow Modal; custom pop-ups (SuccessModal, AddDeliveryZone, CancelPopup, AddProduct, CategoryPicker, AddStock, PrintBarcode) pass size="md". Pages keep lg.
- Filter by category: fixed sheet height (760px, capped to window) so it doesn't jump while searching; 8px between search and the first group.
- Label design Reset: refresh icon recoloured to navy #261F8E to match the secondary button text.
- Products › Filter by category is multi-select: tiles tick/untick, Enter ticks first search match, Ctrl Enter 'Show N categories', Alt C clears. Toolbar button shows first category + '+N'; one removable chip per category.
- Checkout › Add more items (Alt M): New bill opens fresh — search text, category chip and highlight reset, cart kept.
- Assign delivery partner (multi-select): subtitle shows count + first two order numbers + '+N more' (store suffix stripped) so it never runs under the close button.
- List pages (Orders, Customers, Products, Offers): search row and filter pills sit in shared SearchFilters (components/ui/SearchFilters.tsx), always 8px apart. Offers 'Create offer' button shows its N key cap.
- Reports › Expenses: added 'Daily expenses by category' line chart (shared DayChart, one line per category + legend), matching mobile Expense Analytics.
- Reports › Expenses layout: Total expenses (360px) beside Expenses by category, daily chart full width below. Shared smooth() clamps curve control points so lines never dip below the lowest value (0).
- Reports › Expenses: total + daily line chart merged into one card (legend top-right) so the chart fits; category split below. Expenses page 'Where the money went' gets 'See expense report' link + R key → Reports Expenses tab (openReportsTab now accepts 'Expenses').
- Customers multi-select bar (desktop only, not in Figma yet): Send reminder (R), Record payment (P), Delete (Del) in screens/customers/BulkActions.tsx. Reminder/payment only for customers with dues (others listed as skipped); payment has one editable amount per customer + shared Cash/UPI/Card (Alt 1-3), Ctrl Enter saves; Delete keeps customers who still owe money. Needs Figma + mobile design.

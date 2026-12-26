# 01 · Sell: product context and how the owner works

Read this before any task, in Figma or in code. It explains what Sell is, what the desktop version is, and the rules
the product owner (designer) expects on every change. The other files in `docs/`:

| File | What it covers |
|---|---|
| `01_SELL_CONTEXT.md` | This file: product, business rules, design language, working style |
| `02_FIGMA_VS_REACT_GAPS.md` | Everything designed in Figma that the React prototype does not have yet, or has wrong |
| `03_CODE_GUIDELINES.md` | How to write clean code in this prototype |
| `04_FIGMA_WORKFLOW.md` | How to work in the Figma file with Claude (file ids, sections, rules, API gotchas) |

`GEMINI.md`, `BUILD_NOTES.md` and the two `HANDOFF_ADD_PRODUCT_*.md` files are older notes. Where they disagree with
`docs/`, **`docs/` wins** (it is newer, 18 Dec 2026).

---

## 1. What Sell is

**Sell** is a billing, stock and store app for small Indian shops (kirana, sweets, grocery, fish, general stores).
The owner bills customers at the counter, manages products and stock, tracks expenses, customers and dues, and can
open an online store on **BUY**, the sister marketplace / website product.

- **Mobile app** = the main product (Android). Designed on Figma page **"SELL App DEV"**.
- **Desktop web app** = the same product for a laptop / counter PC. Designed on Figma page **"Sell Web App Version"**.
  This repo (`sell-desktop-prototype`) is a clickable React copy of the desktop design.

### Desktop = mobile content, desktop layout
- Desktop must have **the same features and content as mobile**. **No desktop-only features.**
- Desktop may only change the *layout and controls*: pop-ups instead of bottom sheets, tables instead of card lists,
  a right drawer for details, buttons instead of sliders ("slide to confirm" becomes a button), keyboard hints.
- No **Call** button on desktop (a PC can't call).

### Two sales channels
| Channel | Label everywhere | What it is |
|---|---|---|
| Counter / POS | **Offline (Counter)** | Bills made in the shop. Paid by cash, card, or the shop's own UPI QR. The owner marks payment as received by hand. |
| BUY store | **Online (BUY)** | Orders placed on the shop's BUY website. Paid online via Razorpay or COD, delivered by the shop's delivery partners. |

Orders has a segmented **Online / Offline** switch. BUY things use BUY red **#A52226** for *accents only*.

### Business rules that the UI must respect
- **Payment gateway = Razorpay**, only for online BUY orders. Never Cashfree (old, removed). Sell has no Razorpay
  API: it only opens the Razorpay dashboard inside the app. Do not show settlement amounts, KYC, bank change, etc.
  Online orders are verified automatically, so no "Confirm / Verify payment" buttons on BUY orders.
- **Counter UPI** = the shop's own UPI ID (QR). Owner taps **"Mark received · ₹X"** (no slider on desktop).
- **UPI ID only, never a bank account number.** Show "Money goes to sharmastore@okhdfcbank", never "•••• 1234".
- **COD** is only a payment type on BUY orders (plus the max COD order on a delivery zone). Collecting it, amounts to collect
  and cash handover are not tracked anywhere (removed 22 Dec at the owner's request).
- **Customer credit dues**: allowed in the customer flow (Credit due card, Dues tab ledger, Record payment, credit
  settings: limit + settlement day + WhatsApp reminder). **Not** at checkout ("pay later") yet: ask first.
- **Stock overview** lives on **Products** (summary strip above search + 07r pop-up), not Reports.
- **Vendor / business communication** is sent as documents (PO / invoice PDF via share), never as a plain WhatsApp text.

### Subscription (current, 12 Dec 2026)
- **14 days of "Free access"** given once at sign-up (never say "free trial").
- Plans, monthly: **Pro ₹49** (billing, stock, 2 staff) → **Max ₹149** (online payments, dues, 10 staff, offers, POs,
  profit & GST reports) → **Ultra ₹199** (BUY store & website, delivery & COD, multiple stores, unlimited team).
  Yearly = pay 12 months, get **1 extra month free**. Prices shown exclude GST.
- **10-order promise**: after buying, fewer than 10 orders in 30 days means next month free.
- No "PRO" tag anywhere: use an **Upgrade** chip or crown icon. Paywalls are **light** (not dark), no 3D/glass art.
- Desktop subscription screens are in Figma section **22 Subscription**.

### Roles
Owner, Admin (runs the store and its team), Manager (19 custom permission toggles in 7 groups), Employee (gets credit for sales, no billing), Delivery Partner. Owner-only: payouts,
UPI/bank details, Razorpay, the Sell plan.

---

## 2. Design language (house style)

The look is **calm, flat and utilitarian**. Every screen is assembled from the same house components.
Copy the nearest existing screen before inventing anything.

| Token | Value |
|---|---|
| Font | **Plus Jakarta Sans**, mostly **Medium**. Never bold "marketing" type. |
| Brand navy | **#261F8E** (primary buttons, selection, links) |
| BUY red | **#A52226** (BUY accents only; buttons stay navy) |
| Danger | **#E00004** / **#C62828** (destructive buttons, errors) |
| Success | **#00800A** / **#1E8E3E** |
| Text grey | **#6B6B6B** secondary, **#767676** tertiary |
| Border | **#E4E4E4** 1px |
| Card | white, #E4E4E4 stroke, radius 15–16 |
| Modal | white, radius **28**, padding **24**, overlay black **60%** |
| Row divider | **dotted** line #E4E4E4, dash 8/8 (never solid row strokes) |
| Spacing | **4 / 8 / 16 / 24 / 32 / 40 / 48 only.** Never 2, 6, 10, 12, 20, 28. |

### Components and patterns
- **Buttons**: navy pill primary; outline pill secondary (navy 1px stroke, red stroke only for destructive).
  - A **first-layer pop-up** (one overlay over a page) uses full-size buttons: **padding 16/32, 16px text**.
  - A **pop-up on top of another pop-up** uses compact buttons: **padding 10/20, 14px text**.
  - Side-by-side buttons are **8px** apart.
  - Destructive confirmations ("Clear bill", "Delete", "Cancel order") use a **red warning button** and a
    dustbin icon (not an alert triangle).
- **Radio**: off = white + 1px #878787 ring; on = 1.5px navy ring, white gap, navy dot.
- **Checkbox**: the house checkbox (rounded square, navy fill + white tick when on). No browser-default look.
- **Choice chips / payment chips**: selected = lavender (navy ~10%) fill, no stroke, navy text;
  unselected = white + #E4E4E4 border. (Reference: checkout payment chips.)
- **Switches between 2–3 options**: the house tab switcher (sliding pill, animated).
- **Required field** = red `*` after the label. **Optional** = grey "(optional)" **in brackets**.
- **Add / upload tiles**: white with #E4E4E4 border. Never lavender or tinted fill.
- **Icons**: **Hugeicons only** (stroke style), the `pg-icon/*` / `hg-icon/*` components. Never mix other icon sets,
  never text symbols for arrows/enter. Rupee and location icons exist as `pg-icon/rupee-add`, `pg-icon/location-01`.
- **Illustrations**: flat vector, navy #261F8E family (light lavender fills, thin navy outline, small gold #F6C453
  accent). No 3D, no glossy AI stickers, no multicolour art.
- **No tinted or red backgrounds** on cards/notes, **no extra borders**, no gradients on buttons.
- **Growth indicators**: trend icon + % on one line, "from yesterday" below.
- **Tables** (desktop lists): flat, no card, header row then rows with dotted separators, pagination 20 rows,
  keyboard hints in the footer.
- **Keyboard hints** (Kbd chips) are shown in footers / tooltips on desktop.

---

## 3. How the owner works (please follow)

1. **Figma is the source of truth.** Build exactly what is designed: layout, spacing, sizes, text, icons, motion.
   Do not "improve", reword or restyle. If something looks wrong, build it as designed and *mention* it.
2. **Progressive disclosure.** Show the minimum first; extra fields hide behind "+ Add …" / "More details (optional)".
3. **Never override sizes the owner set by hand** in Figma.
4. **Reuse components.** If a piece appears twice, it is a component. Clone house parts; don't invent styling.
5. **Hide, don't delete** old Figma layers/frames.
6. **Everything animates smoothly**: tab switches, steppers, pop-up open/close, numbers.
7. **Short, plain answers.** The owner reads summaries on mobile. Say what changed, what's not done, what needs a decision.
8. **Ask before adding product decisions** (new features, pricing, checkout credit, new permissions).
9. **Tell the owner when Figma AI credits are used** (image/vector generation).
10. Labels: "Offline (Counter)", "Online (BUY)", "Free access", "Upgrade". Rupee as **₹** with Indian grouping (₹4,86,250).

---

## 4. Glossary

| Term | Meaning |
|---|---|
| New bill / New Order | The counter billing pop-up (pick items → checkout) |
| Quick bill | Bill by amount only (no items), with keypad and calculator mode |
| Checkout | Full-screen page: items, customer, discount/charges, payment |
| Hold bill | Park a bill, resume from "Orders on hold" |
| PO | Purchase order to a vendor, created when adding stock |
| Batch | Stock lot with expiry / purchase price |
| Feature on BUY | Make a product visible on the BUY online store |
| Dues / Credit | Money a customer owes the shop |
| W1 / PW1 / P1 / PL* | Mobile subscription screens: welcome, access ended, paywall, plan & billing |

// What Sell needs to be different in the BUY app: { file: [[from, to, times = 1], …] }. `from` is exact text, or a
// pattern. Each must still be found that many times ('+': at least once), or the build stops and names it.

/** screens that open later load later */
const LATER = ['Order', 'Store', 'Pay']
const later = name => [`import ${name} from './screens/${name}.jsx';\n`, `const ${name} = lazy(() => import('./screens/${name}.jsx'));\n`]

export const CHANGES = {
  'App.jsx': [
    ["import { useEffect, useLayoutEffect, useRef, useState } from 'react';", "import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';"],
    ['import { STORE, P,', "import { allUnlocked, savedBy } from '@here/offers.js';\nimport { STORE, P,"],
    ...LATER.map(later),
    // the journey ends at Order Placed: no three-dot menu, refunds, my orders, tracking or alerts about an order
    ["import Refunds, { RefundDetail } from './screens/Refunds.jsx';\n", ''], [' refunds: Refunds, refund: RefundDetail,', ''],
    ["import Orders from './screens/Orders.jsx';\n", ''], [' orders: Orders,', ''],
    // every phone has a sample shopper: no login, address form or address book
    ["import Address from './screens/Address.jsx';\nimport Addresses from './screens/Addresses.jsx';\n", ''], ["import Login from './screens/Login.jsx';\n", ''],
    [' login: Login,', ''], [' address: Address, addresses: Addresses,', ''], ['A.cartpill', 'A.cart', 2],
    [/function Notif\(\) \{[\s\S]*?\n\}\n/g, ''], ['      <Notif />\n', ''],
    ['{C ? <C entry={e} scRef={ref} /> : null}', '{C ? <Suspense fallback={null}><C entry={e} scRef={ref} /></Suspense> : null}'],
    ['{renderSheet(sh.name, sh.arg)}', '<Suspense fallback={null}>{renderSheet(sh.name, sh.arg)}</Suspense>'],
    // the owner sets the shop type and colour in Sell
    ["import ShopPicker from './screens/ShopPicker.jsx';\n", ''], ['      <ShopPicker />\n', ''],
    ["o.id === 'disc' ? b.disc : o.id === 'gift' ? 299 : 49", 'savedBy(o, b)'],
    ['<><b>All offers unlocked</b>', '<><b>{allUnlocked(b)}</b>'],
    // every pop-up has the same handle and header
    ['kind === \'sheet\' && !OWN_GRAB.has(sh.name) ?', "kind === 'sheet' ?"], [', OWN_GRAB }', ' }'],
  ],
  'ui.jsx': [
    ['export function Head({ title, sub, right }) {', 'export function Head({ title, sub, right, onBack }) {'],
    ['<button className="ba-back" onClick={A.back} aria-label="Back">', '<button className="ba-back" onClick={onBack ?? A.back} aria-label="Back">'],
  ],
  'Sheets.jsx': [
    ['...p.opts.map(o => s.sel[o.name]), ', ''],
    [/const M = V2 \+ 'more\/';\n\nfunction More\(\) \{[\s\S]*?\n\}\n/g, ''], ['{ more: More, ', '{ '],
    ["import { Otp } from './screens/Login.jsx';\n", ''], [' otp: Otp,', ''],
    ["import { shopOf } from './shops.js';\nimport { THEME, DEFAULT_HEX } from './theme.js';\n", ''],
    ["import { useEffect, useRef, useState } from 'react';", "import { lazy, useEffect, useRef, useState } from 'react';"],
    ['import { P, PRODUCTS,', "import { savedBy, toGo } from '@here/offers.js';\nimport { DELIVERY, P, PRODUCTS,"],
    ["import { iconUrl } from './catIcons.js';\n", ''],
    ["import M17Scene from './M17Scene.jsx';", "const About17 = lazy(() => import('@here/About.jsx'));"],
    ['<div className="bso-drag"><i className="bso-grab" aria-hidden="true" /><h3>Sort By</h3></div>', '<SheetHead title="Sort By" />'],
    [/\/\* About Modulus Seventeen[\s\S]*?\nfunction About17\([\s\S]*?\n\}\n/g, ''],
    // offers: whatever the shop runs in Sell
    ["{ok ? 'Applied to your cart' : <>Shop for <strong>{inr(o.min - b.sub)}</strong> more</>}", '{toGo(o, b).map((t, i) => (i === 1 ? <strong key={i}>{t}</strong> : t))}'],
    ['const ok = b.sub >= o.min;', 'const ok = b.on.includes(o);'],
    ["if (o.id === 'free') return (", "if (o.kind === 'del') return ("], ['<s>₹49</s>', '<s>{inr(DELIVERY)}</s>'],
    ["{o.id === 'disc' ? 'Festive Offer' : 'Free Gift Unlocked'}", "{o.kind === 'pct' ? o.name : 'Free Gift Unlocked'}"],
    ["{o.id === 'disc' ? '50% Off Applied !' : 'Canvas Tote Bag added !'}", '{o.done} !'], ["{inr(o.id === 'disc' ? b.disc : 299)}", '{inr(savedBy(o, b))}'],
  ],
  'engine.jsx': [
    ['import { P, OFFERS, PARTNER,', "import { opensOnProduct, samplePid, shopper } from '@here/shop.js';\nimport { P, PRODUCTS, OFFERS,"],
    [', seedOrders, seedRefunds, seedAddresses }', ' }'], [" rtab: 'pending', ofilter: 'all',", ''],
    // a phone can open on a product
    ["stack: [entry('home')],", "stack: [entry('home'), ...(opensOnProduct && PRODUCTS.length ? [entry('product', { pid: samplePid(PRODUCTS), instant: true })] : [])],"],
    // an offer counts once it is in use on the bill
    ['b.sub >= o.min && !S.unlocked.has(o.id)', 'b.on.includes(o) && !S.unlocked.has(o.id)'], ['if (b.sub < o.min) S.unlocked', 'if (!b.on.includes(o)) S.unlocked'], ['S.fresh[o.id] = true', 'S.fresh[o.kind] = true'],
    ["name: GIFT.name, label: 'Free', qty: 1, price: 0, img: IMG + 'm-shirts.jpg'", "name: b.gift.name, label: 'Free', qty: 1, price: 0, gives: b.gift.gives, img: b.gift.img"], [' IMG, GIFT,', ''],
    // Sell takes the stock of what was ordered: the options, the pieces in a pack and what is in the free gift
    ["status: 'placed', placedAt", "status: 'placed', cod: S.cod, placedAt"],
    ['label: i.label, qty: l.qty,', 'label: i.label, sel: l.sel, units: l.pack.n, qty: l.qty,'],
    // an order stays placed: nothing packs, delivers, refunds or lists it
    [/\n    \/\/ the store moves the order along[\s\S]*?\n  \};\n  const notify = [\s\S]*?\n  \};\n/g, '\n  };\n'],
    [/    myorders: [\s\S]*?(?=    copy: )/g, ''], [/    (more|callp|support): [^\n]*\n/g, '', 3],
    // the sample shopper is logged in with an address: checkout goes straight to payment
    ['user: null, addr: null,', '...shopper,'],
    ["import { BLR, STORE_LL, reverseGeocode, geocode, kmBetween } from './LiveMap.jsx';\n", ''], [/const SAMPLE_ADDR = [^\n]*\n/g, ''],
    [/  const openLogin = [\s\S]*?\n  \};\n/g, ''], [/  \/\/ saved addresses exist [\s\S]*?  const toAddr = [^\n]*\n/g, ''],
    [/    \/\* address book: [\s\S]*?(?=    sort: )/g, ''], [/    \/\/ cart bar: [\s\S]*?(?=    offers: )/g, ''],
    [/    checkout: \(\) => \{[\s\S]*?\n    \},\n/g, "    checkout: () => go('pay'),\n"], [/    \/\* log in \(Figma[\s\S]*?(?=    \/\/ payment screen )/g, ''],
    [' checkout: false,', ''], [' S.checkout = false;', ''], ['// the cart opens straight away; login and the delivery address are asked for at checkout\n      ', ''],
    // opens on the shop itself; nothing is remembered between visits
    ['picker: true,', 'picker: false,'],
    ['orders: seedOrders(), refunds: seedRefunds(), addresses: seedAddresses()', 'orders: []'],
    ['localStorage.getItem(SHOP_KEY)', 'null'], ['localStorage.getItem(THEME_KEY)', 'null'],
    ['localStorage.setItem(THEME_KEY, S.theme);', ''], ['localStorage.setItem(SHOP_KEY, id);', ''],
  ],
  // the Modulus Seventeen sheet keeps its own colours
  'theme.js': [['function recolor(img) {', "function recolor(img) {\n  if (img.closest('.m17')) return;"]],
  'data.js': [
    ['export const DELIVERY = 49;', "import { bulkPrice } from '@sell/data/pricing';\nimport { shop } from '@here/shop.js';\nexport const DELIVERY = shop.deliveryFee, GST = shop.gst;"],
    ['* .05)', '* GST / 100)'],
    // starts on options that are in stock
    ['export const defaultSel = p => ', 'export const defaultSel = p => p.vars?.length ? Object.fromEntries(p.opts.map((o, i) => [o.name, (p.vars.find(v => v.stock > 0) || p.vars[0]).attrs[i]])) : '],
    // Sell's own prices: each variant has its own, and bulk discounts are ranges
    ['export const unitPrice = (p, sel = {}) => ', 'const varOf = (p, sel) => { const want = p.opts.map(o => sel[o.name]); return p.vars.find(v => v.attrs.every((a, i) => a === want[i])) || p.vars.find(v => v.attrs[0] === want[0]); };\nexport const unitPrice = (p, sel = {}) => p.vars ? varOf(p, sel)?.price ?? p.price : '],
    ['export const mrpOf = (p, price) => ', 'export const mrpOf = (p, price) => p.vars?.find(v => v.price === price)?.mrp ?? '],
    ['export const customUnit = (p, sel, n) => ', 'export const customUnit = (p, sel, n) => p.tiers ? bulkPrice(unitPrice(p, sel), p.tiers, n) : '],
    ['  if (pack.custom) return', '  if (pack.custom || p.tiers) return'],
    // the shop's own offers
    ["import { shop } from '@here/shop.js';\n", "import { shop } from '@here/shop.js';\nimport { offersBill } from '@here/offers.js';\n"],
    [/  const delivery = [^\n]*\n  const disc = [^\n]*\n/g, '  const { on, delivery, disc, gift } = offersBill(sub);\n'], ['gift: sub >= OFFERS[2].min', 'on, gift'],
  ],
  // names only the offers this shop has
  'screens/Cart.jsx': [
    [/<button (className="bc-addr") onClick=\{A\.address\}>([^\n]*)<em>Change<\/em><\/button>/g, '<div $1>$2</div>'],
    [/  const ad = S\.addr;\n  const where = [^\n]*\n/g, "  const ad = S.addr, where = `${ad.area}, ${ad.city} - ${ad.pin}`;\n"],
    ['import { PRODUCTS, STORE, DELIVERY, GIFT,', "import { allUnlocked } from '@here/offers.js';\nimport { GST, OFFERS, PRODUCTS, STORE, DELIVERY,"],
    ['l="GST (5%)"', 'l={`GST (${GST}%)`}'],
    ['<Ring p={1} kind="gift" /><div><b>All offers unlocked</b><small>Free delivery, 50% off and a free tote bag</small>', '<Ring p={1} kind={b.on.length > 1 ? "gift" : b.on[0]?.kind} /><div><b>{allUnlocked(b)}</b><small>{b.on.map(o => o.unlocked).join(", ")}</small>'],
    ['<div className="bc-offer"><OfferCard /><button className="bc-link" onClick={A.offers}>See All Offers</button></div>', '{OFFERS.length ? <div className="bc-offer"><OfferCard /><button className="bc-link" onClick={A.offers}>See All Offers</button></div> : null}'],
    ['fresh.free', 'fresh.del'], ['fresh.disc', 'fresh.pct'], ['<>50% discount <em>', "<>{b.on.find(o => o.kind === 'pct').unlocked} <em>"], ["{GIFT.name.replace(' (free gift)', '')}", '{b.gift.name}'], ['{inr(GIFT.value)}', '{inr(b.gift.value)}'],
  ],
  'screens/Product.jsx': [
    [/export function OptionGroups\([\s\S]*?\n\}\n/g, "import { OptionGroups } from '@here/Options.jsx';\nexport { OptionGroups };\n"],
    // Share sits in the header (Figma 5197:56651); the picked options are named beside their headings, not again as tags
    ['<Head title="Product Details" />', '<Head title="Product Details" right={<button className="bp2-share" onClick={A.share} aria-label="Share">{ICO.shareSoft()}</button>} />'],
    ['              <button className="bp2-share" onClick={A.share} aria-label="Share">{ICO.shareSoft()}</button>\n', ''],
    ['...p.opts.map(o => s.sel[o.name]), ', ''],
  ],
  'screens/Home.jsx': [
    [/<button className="bh-addr" onClick=\{A\.address\}>([\s\S]*?)<\/button>/g, '<div className="bh-addr">$1</div>'],
    ["{a ? `${a.area}, ${a.city} - ${a.pin}` : 'Add your delivery address'}", '{`${a.area}, ${a.city} - ${a.pin}`}'], [/<i className="bh-chev">[^\n]*?<\/i>/g, ''],
    ['{list.length} Products</b>', "{list.length} {list.length === 1 ? 'Product' : 'Products'}</b>"],
    [/\n[^\n]*onClick=\{A\.more\}[^\n]*/g, ''],
    // behind a product the phone opened on, the list waits until the customer goes there
    ['{list.length ? list.map(', '{!seen.current ? null : list.length ? list.map('],
    [/export default function Home\([^\n]*\n[^\n]*useBuy\(\);\n/g, m => `${m}  const seen = useRef(false);\n  if (S.stack.length === 1) seen.current = true;\n`],
  ],
  'screens/Store.jsx': [
    ['import { STORE, OFFERS, V2, inr }', "import { fromTotal } from '@here/offers.js';\nimport StoreMap from '@here/StoreMap.jsx';\nimport { STORE, OFFERS, V2 }"],
    ['import { Head, ICO, MapPin }', 'import { Head, ICO }'], ["import { iconUrl } from '../catIcons.js';\nimport LiveMap, { STORE_LL } from '../LiveMap.jsx';\n", ''],
    [/<LiveMap center=[\s\S]*?<\/LiveMap>/g, '<StoreMap />'],
    ["For cart total <strong>₹ {o.min.toLocaleString('en-IN')}</strong> and more", '{fromTotal(o).map((t, i) => (i === 1 ? <strong key={i}>{t}</strong> : t))}'],
    // only what the shop has
    [/<section>(<p className="bs-sub">Offers Provided<\/p>[\s\S]*?)<\/section>/g, '{OFFERS.length ? <section>$1</section> : null}'],
    [/<section>(<p className="bs-sub">About<\/p>[^\n]*?)<\/section>/g, '{STORE.about ? <section>$1</section> : null}'],
  ],
  'receipt.js': [["'Total paid'", "(o.cod ? 'Pay on delivery' : 'Total paid')", 2], ["'GST (5%)'", '`GST (${GST}%)`', 2], ['import { STORE, inr,', 'import { GST, STORE, inr,']],
  'screens/Order.jsx': [
    ["import { FG, PARTNER, MON, STORE, fmtTime, fmtDay, fmtLong }", 'import { FG, fmtTime, fmtLong, inr }'],
    ['import { PlacedArt, DeliveredArt, CancelledArt, RideArt, PackedArt }', 'import { PlacedArt }'],
    ['<b>Delivery Address</b><small>', '<b>Delivery Address</b><small>{o.user.name} · +91 {o.user.phone}<br />'],
    [/  const t = o\.times[\s\S]*$/g, `  return (
    <div className={'bo st-placed' + (entry.fresh ? ' fresh' : '')}><Head title="Order Placed" />
      <div className="bo-body">
        <div className="bo-info">
          <div className="bo-art placed"><PlacedArt /></div>
          <span className="bo-chip">OTP : {o.otp}</span>
          <div className="bo-msg"><h3 className="bo-h">Order Placed !</h3><p className="bo-p">Your order has been placed successfully and the items are yet to be packed soon</p>{o.cod ? <p className="bo-p">Pay {inr(o.bill.total)} in cash when it arrives</p> : null}</div>
          <p className="bo-small">Order placed on {fmtTime(o.placedAt)}, {fmtLong(o.placedAt)}</p>
        </div>
        <div className="bo-btns">
          <button className="ba-btn wide" onClick={A.home}>Continue Shopping</button>
          <div className="bo-pair"><ReceiptBtn o={o} /></div>
        </div>
        <OrderSummary o={o} />
      </div>
    </div>
  );
}
`],
  ],
  // Razorpay is Sell's only payment provider
  'screens/Pay.jsx': [
    [/const APPS = [\s\S]*?\nfunction Gateway\([\s\S]*?\n\}\n/g, "import { GST } from '../data.js';\nimport { Gateway } from '@here/Gateway.jsx';\n"],
    ['<span>GST (5%)</span>', '<span>GST ({GST}%)</span>'],
    ['cashfree-logo.svg', 'razorpay-logo.svg'], ['Cashfree Payments', 'Razorpay'],
    // cash on delivery: no payment to wait for
    ["const pay = ok => {\n", "const pay = (ok, cod) => {\n    S.cod = !!cod; if (cod) return A.payok();\n"],
  ],
  // styles of the parts replaced or removed above
  'styles/base.css': [[/^\.ba-notif[^\n]*\n/gm, '', '+']],
  'styles/pay.css': [[/^\.bcf[^\n]*\n/gm, '', '+']],
  'styles/product2.css': [[/^\.bp2-chip[ :.][^\n]*\n/gm, '', '+']],
  'styles/sheets.css': [[/^(\.bsh |\.ba-sheet )?\.(bm|bsh-(shop|prof|av|who|edit|grid|tile)|bso-drag|bso-grab)[^\n]*\n/gm, '', '+']],
  'styles/order.css': [[/^(\.bo )?(\.st-(delivered|dispatched)|\.bo-(ill|art)\.(ride|box)|\.bo-(partner|pcard|pmain|pav|pinfo|ptop|pname|call|pat|out|speed|road|sparks)|@keyframes bo-(ride|line|road|twinkle))[^\n]*\n/gm, '', '+']],
}

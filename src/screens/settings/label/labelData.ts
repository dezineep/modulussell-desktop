// The label design: what prints on a barcode label, where, and on what paper. All sizes are in mm.
// One design for every label: Settings › Barcode labels edits it, both Print label pop-ups print with it.
import type { StoreInfo } from '../../../data/stores'
import type { Product, VariantOption } from '../../products/data'

export type LabelItemKey =
  | 'logo' | 'storeName' | 'address' | 'phone' | 'productName'
  | 'batchNo' | 'mfgDate' | 'packedOn' | 'bestBefore'
  | 'barcode' | 'price'
  | 'netQty' | 'vegMark' | 'fssai' | 'productCode' | 'customText'

/** its name and icon wherever it is listed */
export const DETAIL: Record<LabelItemKey, { title: string; icon: string; empty?: string }> = {
  logo: { title: 'Logo', icon: 'st-9778b6bb824eae4c' },
  storeName: { title: 'Store name', icon: 'st-0767e65898e9671d' },
  address: { title: 'Store address', icon: 'st-beefe465325394c4' },
  phone: { title: 'Phone number', icon: 'st-b63fcf12efcd65de' },
  productName: { title: 'Product name', icon: 'st-22ef3693fbaf3a24' },
  batchNo: { title: 'Batch number', icon: 'st-e3e651395d5720ec' },
  mfgDate: { title: 'Made on', icon: 'hg-factory-01' },
  packedOn: { title: 'Packed on', icon: 'st-70509f2f5db0f54e' },
  bestBefore: { title: 'Expiry date', icon: 'st-b28e0fefd3972251' },
  barcode: { title: 'Barcode', icon: 'st-41d66f96bc07cc77' },
  price: { title: 'Price', icon: 'st-5be2b867e8bb0f11' },
  netQty: { title: 'Net quantity', icon: 'st-f7993afee54554dc' },
  vegMark: { title: 'Veg or non-veg', icon: 'st-0113ab261fc4fd01' },
  fssai: { title: 'FSSAI number', icon: 'st-579c5485d83f2c36', empty: 'Add your licence number' },
  productCode: { title: 'Product code', icon: 'st-e3b683f0ae8b0988' },
  customText: { title: 'Your own text', icon: 'st-d3595ed57541b1cb', empty: 'e.g. No exchange' },
}

type DateStyle = '20 Dec 26' | '20/12/26' | '12/2026'
export const DATE_STYLES: readonly DateStyle[] = ['20 Dec 26', '20/12/26', '12/2026']

export const SIDES = ['left', 'center', 'right'] as const

export type LabelItem = {
  id: LabelItemKey
  visible: boolean
  /** 100 = the normal size of this detail */
  sizePct: number
  /** how much of the label's width it may use */
  widthPct: number
  align: (typeof SIDES)[number]
  /** moved from its place, mm */
  x: number
  y: number
  /** words before a batch number or date; a short store name; your own text; the FSSAI number */
  text: string
  bold: boolean
  maxLines: 1 | 2
  showVariant: boolean
  showNumber: boolean
  showSelling: boolean
  showMrp: boolean
  inclTax: boolean
  savings: boolean
  /** Expiry only: days after packing when the batch has no date, 0 = leave it out */
  days: number
  dateStyle: DateStyle
}

export type LabelLayoutId = 'classic' | 'side-by-side' | 'big-price' | 'name-first'
export type PaperKind = 'roll' | 'sheet'
export type Paper = { across: number; down: number; top: number; left: number; gapX: number; gapY: number }

export type LabelDesign = {
  layout: LabelLayoutId
  widthMm: number
  heightMm: number
  /** details run along the height instead of the width */
  sideways: boolean
  items: LabelItem[]
  logoSrc: 'bill' | 'own'
  ownLogo: string | null
  /** blank border inside the label; `lines` null = Auto */
  pad: { top: number; side: number; bottom: number; lines: number | null }
  /** for a printer that prints a little off: + is right / down */
  shift: { x: number; y: number }
  paper: PaperKind
  papers: Record<PaperKind, Paper>
}

const item = (id: LabelItemKey, visible: boolean, p: Partial<LabelItem> = {}): LabelItem => ({
  id, visible, sizePct: 100, widthPct: 100, align: 'center', x: 0, y: 0, text: '', bold: false, maxLines: 2,
  showVariant: true, showNumber: true, showSelling: true, showMrp: true, inclTax: false, savings: false, days: 0, dateStyle: '12/2026', ...p,
})

const defaultItems = (): LabelItem[] => [
  item('logo', false),
  item('storeName', true, { bold: true }),
  item('address', false, { widthPct: 90 }),
  item('phone', false),
  item('productName', true, { bold: true }),
  item('batchNo', true, { text: 'Batch' }),
  item('mfgDate', true, { text: 'Mfg' }),
  item('packedOn', false, { text: 'Pkd', dateStyle: '20 Dec 26' }),
  item('bestBefore', true, { text: 'Exp' }),
  item('barcode', true, { widthPct: 70 }),
  item('price', true, { bold: true }),
  item('netQty', false), item('vegMark', false), item('fssai', false), item('productCode', false), item('customText', false),
]

export const defaultLabelDesign = (): LabelDesign => ({
  layout: 'classic', widthMm: 50, heightMm: 25, sideways: false, items: defaultItems(), logoSrc: 'bill', ownLogo: null,
  pad: { top: 1, side: 1, bottom: 0.5, lines: null }, shift: { x: 0, y: 0 }, paper: 'roll',
  papers: { roll: { across: 1, down: 1, top: 0, left: 0, gapX: 2, gapY: 2 }, sheet: fillA4(50, 25) },
})

export const LABEL_SIZES = ['33 × 25', '38 × 25', '50 × 25', '50 × 30', '50 × 38', '100 × 50'] as const
export const A4 = { w: 210, h: 297 }

/** As many stickers as an A4 sheet holds, centred. */
export function fillA4(w: number, h: number, gapX = 0, gapY = 0): Paper {
  const fit = (page: number, size: number, gap: number) => Math.max(1, Math.floor((page + gap) / (size + gap)))
  const edge = (page: number, size: number, gap: number, n: number) => Math.max(0, Math.floor(page - n * size - (n - 1) * gap) / 2)
  const across = fit(A4.w, w, gapX), down = fit(A4.h, h, gapY)
  return { across, down, gapX, gapY, left: edge(A4.w, w, gapX, across), top: edge(A4.h, h, gapY, down) }
}
/** Room the stickers take on the paper, blank edges included. */
export const paperUse = (d: LabelDesign) => {
  const p = d.papers[d.paper]
  return { w: p.left + p.across * d.widthMm + (p.across - 1) * p.gapX, h: p.top + p.down * d.heightMm + (p.down - 1) * p.gapY }
}

/** Space between lines: Auto is 0.5 mm on labels under 35 mm tall, 1 mm on taller ones. */
export const lineGap = (d: LabelDesign) => d.pad.lines ?? (d.heightMm < 35 ? 0.5 : 1)

const ORDER: Partial<Record<LabelLayoutId, LabelItemKey>> = { 'big-price': 'price', 'name-first': 'productName' }
/** The same details in another arrangement: only their order, size and place change. */
export function applyLayout(d: LabelDesign, layout: LabelLayoutId): LabelDesign {
  const rank = new Map(defaultItems().map((i, n) => [i.id, n]))
  const first = ORDER[layout]
  const items = [...d.items]
    .sort((a, b) => Number(b.id === first) - Number(a.id === first) || rank.get(a.id)! - rank.get(b.id)!)
    .map(i => ({ ...i, x: 0, y: 0, sizePct: i.id === first ? 130 : 100, widthPct: i.id === 'barcode' ? (layout === 'side-by-side' ? 100 : 70) : i.widthPct }))
  return { ...d, layout, items }
}

/** Size, width, side and place a detail starts with in this layout. */
export function itemStart(d: LabelDesign, id: LabelItemKey) {
  const { sizePct, widthPct, align, x, y } = applyLayout(defaultLabelDesign(), d.layout).items.find(i => i.id === id)!
  return { sizePct, widthPct, align, x, y }
}

/* ---------------- what is printed ---------------- */
export type LabelContent = {
  storeName: string; address: string; phone: string; billLogo?: string
  productName: string; variant?: string; barcode: string; price: number; mrp?: number
  batchNo?: string; mfg?: Date; packed?: Date; expiry?: Date
  netQty?: string; veg?: boolean; productCode?: string
}
type Shop = { store: StoreInfo; details: { businessName: string; contactPhone: string }; address: { shopNo: string; road: string; city: string; pincode: string } }

const shopContent = ({ store, details, address: a }: Shop) => ({
  storeName: details.businessName || store.name,
  address: [a.shopNo, a.road, a.city, a.pincode].filter(Boolean).filter((v, i, l) => !l.slice(0, i).some(p => p.includes(v))).join(', '),
  phone: details.contactPhone, billLogo: store.avatar,
})

/** Sample product shown while designing. */
export const sampleContent = (shop: Shop): LabelContent => ({
  ...shopContent(shop), productName: 'Basmati Rice Premium', variant: '1 kg', barcode: '8901234567890', price: 120, mrp: 135,
  batchNo: 'B-0002', mfg: new Date(2026, 9, 5), packed: new Date(2026, 11, 17), expiry: new Date(2027, 5, 30),
  netQty: '1 kg', veg: true, productCode: 'AB-102',
})

/** The label of a real product (or one of its variants). A detail the product doesn't have is left out. */
export function productContent(shop: Shop, p: Product, v?: VariantOption | null): LabelContent {
  const batch = v?.batches?.[0]
  const expiry = batch?.expiry ? new Date(batch.expiry) : undefined
  return {
    ...shopContent(shop), productName: p.name, variant: v?.label, barcode: (v?.barcode || p.barcode || '').replace(/\s/g, ''),
    price: v?.price ?? p.priceNum, mrp: v ? v.mrp : p.mrpNum,
    batchNo: batch?.no, packed: new Date(), expiry: expiry && !isNaN(expiry.getTime()) ? expiry : undefined,
    netQty: /\b\d+(\.\d+)?\s?(kg|g|ml|l)\b/i.exec(`${v?.label ?? ''} ${p.name}`)?.[0],
  }
}

const two = (n: number) => String(n).padStart(2, '0')
function formatDate(d: Date, style: DateStyle) {
  const yy = two(d.getFullYear() % 100)
  if (style === '12/2026') return `${two(d.getMonth() + 1)}/${d.getFullYear()}`
  if (style === '20/12/26') return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${yy}`
  return `${d.getDate()} ${d.toLocaleString('en-IN', { month: 'short' })} ${yy}`
}

/** The text a detail prints, or '' when there is nothing to print. */
export function labelText(it: LabelItem, c: LabelContent): string {
  const withWords = (v?: string) => (v ? `${it.text.trim()}${it.text.trim() ? ': ' : ''}${v}` : '')
  const date = (d?: Date) => withWords(d && formatDate(d, it.dateStyle))
  switch (it.id) {
    case 'storeName': return it.text || c.storeName
    case 'address': return c.address
    case 'phone': return `Ph: ${c.phone}`
    case 'productName': return it.showVariant && c.variant && !c.productName.includes(c.variant) ? `${c.productName} ${c.variant}` : c.productName
    case 'batchNo': return withWords(c.batchNo)
    case 'mfgDate': return date(c.mfg)
    case 'packedOn': return date(c.packed)
    case 'bestBefore': return date(c.expiry ?? (it.days && c.packed ? new Date(c.packed.getTime() + it.days * 86400000) : undefined))
    case 'netQty': return c.netQty ? `Net wt ${c.netQty}` : ''
    case 'vegMark': return c.veg == null ? '' : c.veg ? 'Veg' : 'Non-veg'
    case 'fssai': return it.text ? `FSSAI ${it.text}` : ''
    case 'productCode': return c.productCode ?? ''
    case 'customText': return it.text
    default: return ''
  }
}

/** Batch details next to each other share one line. */
export const BATCH_ITEMS: LabelItemKey[] = ['batchNo', 'mfgDate', 'packedOn', 'bestBefore']
/** Details as wide as their own words. */
export const NO_WIDTH: LabelItemKey[] = ['logo', 'price', 'vegMark', 'netQty', 'productCode', ...BATCH_ITEMS]

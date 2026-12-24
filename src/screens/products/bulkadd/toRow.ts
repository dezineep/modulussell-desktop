// One item of the file → a product ready to check, filled in the same draft the Add product form uses.
import { UNITS, type Unit } from '../../../data/units'
import { createInitialDraft, type AddProductDraft, type AttrDef } from '../addproduct/addProductState'
import { GROUPS } from '../addproduct/CategoryPicker'
import { buildCombinations } from '../addproduct/variants/AttrEditor'
import { readDate } from './readDate'
import { setBatch, setCost, setDiscount, setGst, setMrp, setSell, setStock, setUnit } from './edit'
import type { Item } from './readFile'

/** What the file said where it could not be used: asked about on that field until something is typed or picked there. */
export type Unclear = Partial<Record<'category' | 'unit' | 'cost' | 'stock' | 'discount' | 'barcode' | 'variants' | 'hsn' | 'gstPct' | 'lowAlert' | 'minQty' | 'expiry', string>>
export type BulkRow = { id: string; draft: AddProductDraft; unclear: Unclear }

const MAX_VARIANTS = 100
const tidy = (s: string) => s.toLowerCase().replace(/\band\b/g, '').replace(/[^\p{L}\p{M}\p{N}]/gu, '').replace(/s$/, '')

const OTHER_NAMES: Partial<Record<Unit, string>> = {
  Piece: 'pc pcs nos no number each ea unit', Kg: 'kilo kilogram kgs', g: 'gm gms gram', Litre: 'l ltr lt liter', ml: 'millilitre milliliter', Pack: 'pkt packet pk pouch',
  Box: 'bx boxes', Dozen: 'dz doz', Pair: 'pr', Bottle: 'btl', Bag: 'sack', Carton: 'ctn case', Carat: 'ct', Metre: 'm mtr meter', Feet: 'ft foot',
}
const UNIT_OF = new Map(UNITS.flatMap(u => [u, ...(OTHER_NAMES[u]?.split(' ') ?? [])].map(w => [tidy(w), u] as const)))

/** "₹1,200/-", "Rs. 45.50", "24 pcs" or "120 per kg" → the number alone; nothing when it isn't one ("2 dozen" is not 2) */
function amount(s: string) {
  const [, n = '', word = ''] = /^(\d+(?:\.\d+)?)(?:\/?-)?\s*(?:\/|per\b)?\s*([a-z]*)\.?$/i.exec(s.replace(/₹|\brs\.?|\brs(?=\d)|\binr|\bmrp|,/gi, '').trim()) ?? []
  return !word || (UNIT_OF.has(tidy(word)) && UNIT_OF.get(tidy(word)) !== 'Dozen') || /^(only|rs)$/i.test(word) ? n.replace(/\.0+$/, '') : ''
}
/** "120, 220", "120 / 220" or "120|220" → one for each variant. The comma in "1,200" is part of the number. */
function split(text: string) {
  const parts = text.split(/\s*[;|\n]\s*|,\s+|\s+\/\s+/)
  return parts.length > 1 || /^\D*\d{1,2}(,\d{2})*,\d{3}\D*$/.test(text) ? parts : text.split(',')
}
/** what shops write in a cell they leave empty */
const NOTHING = /^(-+|–|—|\.|n\/?a|nil|none|null|#n\/a)$/i

const CATEGORIES = GROUPS.flatMap(g => g.cats)
/** the one whose name is this word, or the only one holding it ("Biscuits") */
function named<T extends { name: string }>(list: T[], word: string) {
  const w = tidy(word), holding = w.length > 3 ? list.filter(x => tidy(x.name).includes(w)) : []
  return list.find(x => tidy(x.name) === w) ?? (holding.length === 1 ? holding[0] : undefined)
}
function findCategory(category = '', sub = ''): { value: string; unclear?: string } {
  if (!category && !sub) return { value: '' }
  const cat = category ? named(CATEGORIES, category) : undefined
  const word = sub || (cat ? '' : category)
  if (!word) return { value: cat!.name }
  for (const c of cat ? [cat] : CATEGORIES) {
    const s = named(c.subs, word)
    if (s) return { value: `${c.name} › ${s.name}` }
  }
  return { value: cat?.name ?? '', unclear: word }
}

/** "Size: S, M; Colour: Black, White" → its attributes; values without a name become "Option" */
function readAttrs(text: string): AttrDef[] {
  return text.split(/[;|\n]/).filter(p => p.trim()).map((part, i) => {
    const [, name = 'Option', list] = /^(?:([^:=]+)[:=])?([\s\S]*)$/.exec(part)!
    return { id: `a${i}`, name: name.trim(), values: [...new Set(list.split(/[,/]/).map(v => v.trim()).filter(Boolean))] }
  }).filter(a => a.values.length)
}

/** the highest GST there is */
const TOP_GST = 40
/** "18%", "GST @ 18", 0.18 or "Exempt" → the rate; undefined when it isn't one */
function gstRate(text: string) {
  if (/^(nil|exempt|zero|non|no\b)/i.test(text)) return 0
  const n = Number(/^(?:[a-z]+)?[\s@:-]*(\d+(?:\.\d+)?)\s*%?\s*(?:[a-z]+)?$/i.exec(text)?.[1])
  const rate = [3, 5, 12, 18, 28, 40].find(r => Math.abs(n * 100 - r) < 1e-6) ?? n // 0.18 is 18% written without its sign
  return rate <= TOP_GST ? rate : undefined
}
/** Excel drops the 0 in front of 0402: codes always have an even number of digits */
const hsnCode = (text: string) => { const c = text.replace(/[\s.'-]/g, ''); return /^\d{3,8}$/.test(c) ? c.padStart(c.length + (c.length % 2), '0') : '' }

/** The details that show only once a product is opened. */
function readMore(d: AddProductDraft, cells: Item['cells'], gst: string[], unclear: Unclear): AddProductDraft {
  let next = { ...d, brand: cells.brand ?? '', buyDescription: (cells.about ?? '').slice(0, 300), hsn: hsnCode(cells.hsn ?? '') }
  if (cells.hsn && !next.hsn) unclear.hsn = cells.hsn
  const rates = gst.map(gstRate).filter(r => r != null)
  if (rates.length < gst.length) unclear.gstPct = gst.join(', ')
  else if (rates.length) next = setGst(next, String(Math.max(...rates)))
  if (/^(no|n|false|0|excl|extra|without)/i.test(cells.gstInside ?? '')) next.taxInclusive = false
  for (const [key, text] of [['lowAlert', cells.low], ['minQty', cells.least]] as const) {
    if (!text || /^(yes|no|0)$/i.test(text)) continue
    const n = amount(text), unit = UNIT_OF.get(tidy(/[a-z]+/i.exec(text)?.[0] ?? ''))
    if (n && (!unit || unit === d.unit)) next[key] = n // "500 g" of something sold by the kg is not 500
    else unclear[key] = text
  }
  const expiry = cells.expiry && !/^no/i.test(cells.expiry) ? cells.expiry : '', date = expiry && readDate(expiry)
  if (expiry && !date) unclear.expiry = expiry
  return cells.batch || date ? setBatch(next, { batch: cells.batch ?? '', expiry: date }) : next
}

export function toRow({ cells: written, rupeesOff }: Item, id: string): BulkRow {
  const cells = Object.fromEntries(Object.entries(written).filter(([, v]) => !NOTHING.test(v))) as Item['cells']
  const unclear: Unclear = {}
  let d: AddProductDraft = { ...createInitialDraft(), name: (cells.name ?? '').replace(/\s+/g, ' ') }

  const attrs = readAttrs(cells.variants ?? ''), combos = buildCombinations(attrs)
  if (cells.variants && (!combos.length || combos.length > MAX_VARIANTS)) unclear.variants = cells.variants
  else if (combos.length) d = { ...d, attrDefs: attrs, variants: combos.map((c, i) => ({ id: `v-${i}-${c.join('-')}`, attrs: c, mrp: '', stock: '', barcode: '', featuredOnBuy: true })) }

  /** one value, or "120, 220" with one for each variant; undefined when it can't be read */
  const values = (text: string) => {
    const parts = split(text).map(amount)
    return d.variants.length > 1 && parts.length === d.variants.length && parts.every(Boolean) ? parts : amount(text) || undefined
  }
  const use = (text: string | undefined, set: typeof setCost, key?: 'cost' | 'stock') => {
    const v = text && values(text)
    if (v) d = set(d, v)
    else if (text && key) unclear[key] = text
  }
  use(cells.mrp || cells.sell, setMrp)
  use(cells.cost, setCost, 'cost')
  use(cells.stock, setStock, 'stock')

  const discount = cells.discount?.replace(/\b(off|flat|discount)\b/gi, '').trim()
  const off = discount ? amount(discount.replace('%', '')) : ''
  if (off) { if (Number(off)) d = setDiscount(d, off, discount!.includes('%') || (!rupeesOff && !/₹|rs/i.test(discount!) && Number(off) <= 100) ? '%' : '₹') }
  else if (discount) unclear.discount = discount
  else if (cells.mrp) use(cells.sell, setSell)

  const unit = cells.unit && UNIT_OF.get(tidy(cells.unit.replace(/^(per|1)\s+/i, '')))
  if (unit) d = setUnit(d, unit)
  else if (cells.unit) unclear.unit = cells.unit

  const category = findCategory(cells.category, cells.sub)
  d = { ...d, category: category.value }
  if (category.unclear) unclear.category = category.unclear

  const code = cells.barcode?.replace(/^'/, '') ?? '', codes = code.split(/[,;|/]/).map(c => c.replace(/[\s']/g, ''))
  if (/^\d(\.\d+)?e\+?\d+$/i.test(code)) unclear.barcode = code // Excel shortened it, the last digits are gone
  else if (d.variants.length > 1 && codes.length === d.variants.length) d = { ...d, variants: d.variants.map((v, i) => ({ ...v, barcode: codes[i] })) }
  else d = { ...d, barcode: code.replace(/\s/g, '') }

  // half to the centre and half to the state: "CGST 9%" is 18%
  const half = gstRate(written.halfGst || 'x')
  d = readMore(d, cells, [written.gst, half == null ? written.halfGst : `${half * 2}`].filter((g): g is string => !!g && !/^\W*(n\/?a)?$/i.test(g)), unclear)

  const link = /^https?:\/\/\S+$/i.exec(cells.photo ?? '')?.[0]
  return { id, draft: link ? { ...d, photos: [link] } : d, unclear }
}

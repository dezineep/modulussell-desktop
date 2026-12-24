// What must be put right before a product can be added, each on the field it belongs to.
import { barcodeOwner } from '../addproduct/barcodeOwner'
import { products } from '../store'
import { numbersOf } from './edit'
import type { BulkRow, Unclear } from './toRow'

export type ProblemField = 'name' | 'mrp' | 'sell' | keyof Unclear
export type Problem = { field: ProblemField; text: string; /** which variant, when it is not all of them */ at?: number }

const FOLDED: ProblemField[] = ['category', 'unit', 'barcode', 'discount', 'variants', 'hsn', 'gstPct', 'lowAlert', 'minQty', 'expiry']
/** shows only while the product's details are open */
export const inDetails = (p: Problem) => p.at == null && FOLDED.includes(p.field)

/** "Kaju  katli" and "Kaju Katli." are the same product */
const same = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()

const UNCLEAR: Record<keyof Unclear, (word: string) => string> = {
  category: w => `“${w}” is not in the list. Pick the closest one`,
  unit: w => `“${w}” is not in the list. Pick a unit`,
  barcode: () => 'Excel cut this barcode short. Type or scan it again',
  cost: () => 'Type a price', stock: () => 'Type a number', discount: () => 'Type a number',
  variants: () => 'These variants can’t be read. Add them here',
  hsn: () => 'Type 4 to 8 digits', gstPct: () => 'Type a number', lowAlert: () => 'Type a number', minQty: () => 'Type a number', expiry: () => 'Select date',
}

/** What one product tells about itself, whatever else is in the file. */
type Own = { name: string; codes: { code: string; at?: number }[]; problems: Problem[] }
function readOwn({ draft: d, unclear }: BulkRow, shop: Set<string>): Own {
  const problems: Problem[] = [], add = (field: ProblemField, text: string, at?: number) => { problems.push({ field, text, at }) }
  const name = same(d.name)
  if (!name) add('name', 'Add a name')
  else if (shop.has(name)) add('name', 'Already in your shop. Change the name')

  const { mrp, sell, cost } = numbersOf(d), n = (s: string) => Number(s) || 0
  /** on the product when every variant has it, otherwise on each variant that does */
  const each = (field: ProblemField, text: string, bad: (i: number) => boolean) => {
    const at = mrp.flatMap((_, i) => (bad(i) ? [i] : []))
    if (at.length === mrp.length) add(field, text)
    else at.forEach(i => add(field, text, i))
  }
  each('mrp', 'Add MRP', i => !n(mrp[i]))
  each('sell', 'Above MRP', i => !!n(mrp[i]) && n(sell[i]) > n(mrp[i]))
  each('sell', 'Can’t be 0', i => !!n(mrp[i]) && !n(sell[i]))
  if (!unclear.cost) each('cost', 'Above selling price', i => !!n(mrp[i]) && n(cost[i]) > n(sell[i]))

  const codes = [{ code: d.barcode }, ...d.variants.map((v, at) => ({ code: v.barcode, at }))].filter(c => c.code)
  for (const { code, at } of codes as Own['codes']) {
    const owner = barcodeOwner(code)
    if (owner) add('barcode', `Already on ${owner}`, at)
  }
  for (const [field, word] of Object.entries(unclear) as [keyof Unclear, string][]) add(field, UNCLEAR[field](word))
  return { name, codes, problems }
}

/** Problems of every row, by row id. Only a row that changed is read again; the others are just compared for the same name or barcode.
 *  A row whose problems did not change gets the same list back, so it is not drawn again. */
export function checker() {
  let before = new Map<string, Problem[]>(), list: unknown, shop = new Set<string>(), known = new WeakMap<BulkRow, Own>()
  const ownOf = (r: BulkRow) => {
    let own = known.get(r)
    if (!own) known.set(r, own = readOwn(r, shop))
    return own
  }
  return (rows: BulkRow[]) => {
    if (list !== products.get()) { list = products.get(); known = new WeakMap(); shop = new Set(products.get().map(p => same(p.name))) }
    const names = new Set<string>(), codes = new Set<string>()
    const now = new Map(rows.map(r => {
      const own = ownOf(r), twice: Problem[] = []
      if (own.name && !shop.has(own.name) && names.has(own.name)) twice.push({ field: 'name', text: 'Already in this file. Change the name' })
      names.add(own.name)
      for (const { code, at } of own.codes) {
        if (codes.has(code) && !own.problems.some(p => p.field === 'barcode' && p.at === at)) twice.push({ field: 'barcode', text: 'Used twice in this file', at })
        codes.add(code)
      }
      const found = twice.length ? [...twice, ...own.problems] : own.problems, old = before.get(r.id)
      return [r.id, old && (old === found || JSON.stringify(old) === JSON.stringify(found)) ? old : found] as const
    }))
    return (before = now)
  }
}

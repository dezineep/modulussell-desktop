// What a scanned code means. One lookup for New Order (scanner typing on the page) and the Scan item pop-up.
import { NEW_SHOP } from '../../data/fresh'
import { BARCODES, EXPIRED, PRODUCTS, batchesOf, byId, parseBatchLabel, variantKey, type Batch, type Cart } from './data'

type Hit = { id: string; choice?: number }

/** Saved barcodes are sometimes written with spaces ("8901 0382 1544 7"), and letters can come in either case. */
const clean = (code: string) => code.replace(/\s/g, '').toUpperCase()

/** Barcodes saved on the Products page; replaced on every sync, so edited and deleted ones never linger. */
let catalogCodes = new Map<string, Hit>()
export const setCatalogCodes = (list: [string | undefined, Hit][]) => {
  catalogCodes = new Map()
  for (const [code, hit] of list) if (code && !catalogCodes.has(clean(code))) catalogCodes.set(clean(code), hit)
}

const known = (code: string): Hit | undefined => {
  const hit = BARCODES[clean(code)] ?? catalogCodes.get(clean(code))
  return hit && byId[hit.id] ? hit : undefined
}
/** Name of the product a barcode is saved on. */
export const productWithCode = (code: string) => byId[known(code)?.id ?? '']?.name
export const isKnownCode = (code: string) => !!known(parseBatchLabel(code)?.base ?? code)
/** No product has this barcode: "New product found". The sample shop says so for 0 only, and stands in a product for any other code. */
export const isNewCode = (code: string) => /^0+$/.test(code) || (!!NEW_SHOP && !isKnownCode(code))

// Prototype: each distinct unknown barcode picks a different product (skipping items already in the cart
// when possible) and remembers that barcode -> product mapping for re-scans. Type 0 to see "New product found".
const SESSION_SCANS: Record<string, Hit> = {}
let demoNext = 0

function pickForUnknown(c: string, cart: Cart): Hit {
  if (SESSION_SCANS[c] && byId[SESSION_SCANS[c].id]) return SESSION_SCANS[c]
  const list = PRODUCTS.filter(p => p.kind === 'single' || !!p.variants)
  const at = (i: number): Hit => {
    const p = list[i % list.length]
    return { id: p.id, choice: p.variants ? i % p.variants.length : undefined }
  }
  let step = 0
  while (step < list.length) {
    const h = at(demoNext + step)
    if (!cart[h.choice != null ? variantKey(h.id, h.choice) : h.id]) break
    step++
  }
  const picked = at(demoNext + (step < list.length ? step : 0))
  demoNext = (demoNext + step + 1) % list.length
  return (SESSION_SCANS[c] = picked)
}

/** The product a code stands for, its bill line, and its batch when the code is a batch label. */
export function resolveScan(code: string, cart: Cart): Hit & { line: string; batch?: Batch; expired?: Batch } {
  const label = parseBatchLabel(code)
  const base = label?.base ?? code
  const hit = known(base) ?? pickForUnknown(clean(base), cart)
  // variants are their own cart line
  const line = byId[hit.id].variants ? variantKey(hit.id, hit.choice ?? 0) : hit.id
  return {
    ...hit, line,
    expired: label ? EXPIRED[line]?.find(b => b.no === label.no) : undefined,
    batch: label && byId[line].kind !== 'weight' ? batchesOf(line)?.find(b => b.no === label.no) : undefined, // loose items still go by weight
  }
}

// "Generate missing barcodes" in Add from Excel: fills them in, and takes them out again when it is turned off.
import { codeMaker } from '../ownCodes'
import type { BulkRow } from './toRow'

/** codes a row still needs: one, or one for each variant without, as every variant has its own label. A barcode Excel cut short is not missing, it is to be fixed. */
export const missingOf = ({ draft: d, unclear }: BulkRow) =>
  (unclear.barcode ? 0 : d.variants.length ? d.variants.filter(v => !v.barcode).length : d.barcode ? 0 : 1)

export const codesOf = (rows: BulkRow[]) => rows.flatMap(({ draft: d }) => [d.barcode, ...d.variants.map(v => v.barcode)]).filter(Boolean)

/** The rows with every missing code filled in, and the codes given. A row that needed none stays the same object. `all`: the whole list, for codes in use. */
export function giveCodes(rows: BulkRow[], all = rows) {
  const given: string[] = [], make = codeMaker(codesOf(all)), next = () => { const code = make(); given.push(code); return code }
  const out = rows.map(r => {
    if (!missingOf(r)) return r
    const d = r.draft
    return { ...r, draft: d.variants.length ? { ...d, variants: d.variants.map(v => (v.barcode ? v : { ...v, barcode: next() })) } : { ...d, barcode: next() } }
  })
  return { rows: out, given }
}

/** Turned off again: only the codes given are taken back, typed and scanned ones stay. */
export function takeBack(rows: BulkRow[], given: Set<string>) {
  const keep = (code: string) => (given.has(code) ? '' : code)
  return rows.map(r => {
    const d = r.draft
    if (!given.has(d.barcode) && !d.variants.some(v => given.has(v.barcode))) return r
    return { ...r, draft: { ...d, barcode: keep(d.barcode), variants: d.variants.map(v => (given.has(v.barcode) ? { ...v, barcode: '' } : v)) } }
  })
}

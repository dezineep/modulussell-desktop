// Which batches a delivery of batch-wise stock goes to (rows drawn by BatchRows).
// It makes a new batch, numbered by itself; more new ones can be added, and any batch the shop already has can get some too.
import { nextBatchNo, weightedAvgPrice, type Batch } from './addproduct/stock/data'

/** a new batch; no `no`: the next number, no `price`: what it was last bought at */
export type NewBatch = { id: number; no?: string; qty: string; expiry: string; price?: string }
/** all that was typed for one product or variant; `tops`: added to a batch the shop has, by its id */
export type BatchIn = { fresh: NewBatch[]; tops: Record<string, string> }
/** as it is saved */
export type LotIn = { no: string; qty: number; expiry: string; price?: number }

export const NOTHING_IN: BatchIn = { fresh: [{ id: 0, qty: '', expiry: '' }], tops: {} }
export const round = (n: number) => Math.round(n * 1000) / 1000
export const sameNo = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
export const sumOf = (lots: LotIn[]) => round(lots.reduce((n, l) => n + l.qty, 0))
/** everything goes into one new batch: its boxes can sit in the product's own row */
export const isOneNew = (b: BatchIn) => b.fresh.length === 1 && !Object.values(b.tops).some(q => Number(q) > 0)

const EMPTY: Batch = { id: '', no: '', qty: '', expiry: '', price: '', added: '' }
/** batch numbers in order; new ones follow the highest number in use */
export function newNumbers(have: Batch[], fresh: NewBatch[]) {
  const used = [...have]
  return fresh.map(l => {
    const no = l.no?.trim() || nextBatchNo(used)
    used.push({ ...EMPTY, no })
    return no
  })
}

/** `cost`: what it was last bought at. More of a batch the shop has comes in at that batch's price. */
export function lotsOf(have: Batch[], b: BatchIn, cost: number | null): LotIn[] {
  const nos = newNumbers(have, b.fresh)
  return [
    ...b.fresh.map((l, i) => ({ no: nos[i], qty: Number(l.qty) || 0, expiry: l.expiry, price: Number(l.price) || cost || undefined })),
    ...have.map(h => ({ no: h.no, qty: Number(b.tops[h.id]) || 0, expiry: h.expiry, price: Number(h.price) || cost || undefined })),
  ].filter(l => l.qty > 0)
}
export const priceOf = (lots: LotIn[]) => weightedAvgPrice(lots.map(l => ({ ...EMPTY, qty: String(l.qty), price: String(l.price ?? '') }))) || undefined

export const setNew = (b: BatchIn, id: number, change: Partial<NewBatch>): BatchIn => ({ ...b, fresh: b.fresh.map(l => (l.id === id ? { ...l, ...change } : l)) })
/** a new total (typed, filled or scanned): the first new batch takes the difference */
export function setTotal(have: Batch[], b: BatchIn, total: string): BatchIn {
  const first = b.fresh[0], rest = round(sumOf(lotsOf(have, b, null)) - (Number(first.qty) || 0))
  return setNew(b, first.id, { qty: rest ? String(Math.max(0, round(Number(total) - rest)) || '') : total })
}

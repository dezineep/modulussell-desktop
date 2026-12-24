// The shop's own barcodes for products that came without one: PQ001, PQ002 … PQ1000.
import { OWN_CODE } from '../../components/barcodeScanner'
import { products } from './store'

/** Gives one new code after another, carrying on after the highest in the shop, and in `used`, so no two are the same. */
export function codeMaker(used: Iterable<string> = []) {
  let last = 0
  const see = (code?: string) => { if (code && OWN_CODE.test(code)) last = Math.max(last, Number(code.slice(2))) }
  for (const p of products.get()) { see(p.barcode); p.variants?.forEach(v => see(v.barcode)) }
  for (const code of used) see(code)
  return () => `PQ${String(++last).padStart(3, '0')}`
}

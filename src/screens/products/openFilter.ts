// One-shot: another screen (Home's Low Stock card) asks Products to open with a filter on. Peek in render, clear in an effect (StrictMode-safe).
import type { ProductFilter } from './ProductViews'
type Open = ProductFilter | 'low' // low: the stock overview's Low stock row
let next: Open | null = null
export const openProductsFilter = (f: Open) => { next = f }
export const peekProductsFilter = () => next
export const clearProductsFilter = () => { next = null }

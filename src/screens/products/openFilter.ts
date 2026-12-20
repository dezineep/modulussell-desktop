// One-shot: another screen (Home's Low Stock card) asks Products to open with a filter on. Peek in render, clear in an effect (StrictMode-safe).
import type { ProductFilter } from './ProductViews'
let next: ProductFilter | null = null
export const openProductsFilter = (f: ProductFilter) => { next = f }
export const peekProductsFilter = () => next
export const clearProductsFilter = () => { next = null }

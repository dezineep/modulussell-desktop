import { oneShot } from '../../data/oneShot'
import type { ProductFilter } from './ProductViews'
/** Home's Out of stock tile and Reports' alerts: Products opens on this filter. low = the stock overview's Low stock row */
const open = oneShot<ProductFilter | 'low'>()
/** Home's start guide › Put on BUY: Products opens on this product's form */
export const editProductOpen = oneShot<string>()
export const openProductsFilter = open.ask
export const peekProductsFilter = open.peek
export const clearProductsFilter = open.clear

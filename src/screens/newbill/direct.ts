// Sidebar "Scan item" / "Quick bill" open the scanner or Quick bill straight away, without the New Order pop-up behind.
let next: 'scan' | 'quick' | null = null
export const openDirect = (d: 'scan' | 'quick', code?: string) => { next = d; scanCode = code ?? null }
// a barcode scanned on another screen: Scan item opens with it already scanned
let scanCode: string | null = null
export const peekScanCode = () => scanCode
/** Read during render (StrictMode renders twice); cleared from an effect once mounted. */
export const peekDirect = () => next
export const clearDirect = () => { next = null; prefill = null; scanCode = null; amount = null }
// Products "Add to bill": New Order opens with this text already in the search box
let prefill: string | null = null
export const openWithProduct = (name: string) => { prefill = name }
export const peekPrefill = () => prefill
// Home's Calculator › Create order: Quick bill opens with this amount already typed
let amount: number | null = null
export const openQuickBill = (n?: number) => { openDirect('quick'); amount = n ?? null }
export const peekAmount = () => amount

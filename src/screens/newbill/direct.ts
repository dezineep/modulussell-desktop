// Sidebar "Scan item" / "Quick bill" open the scanner or Quick bill straight away, without the New Order pop-up behind.
let next: 'scan' | 'quick' | null = null
export const openDirect = (d: 'scan' | 'quick') => { next = d }
/** Read during render (StrictMode renders twice); cleared from an effect once mounted. */
export const peekDirect = () => next
export const clearDirect = () => { next = null; prefill = null }
// Products "Add to bill": New Order opens with this text already in the search box
let prefill: string | null = null
export const openWithProduct = (name: string) => { prefill = name }
export const peekPrefill = () => prefill

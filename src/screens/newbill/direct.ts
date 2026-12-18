// Sidebar "Scan item" / "Quick bill" open the scanner or Quick bill straight away, without the New Order pop-up behind.
let next: 'scan' | 'quick' | null = null
export const openDirect = (d: 'scan' | 'quick') => { next = d }
/** Read during render (StrictMode renders twice); cleared from an effect once mounted. */
export const peekDirect = () => next
export const clearDirect = () => { next = null }

// Opens the system share sheet (Windows / macOS / phone) via the Web Share API.
// Where the browser has none (e.g. Firefox desktop), it copies the link instead.
// Resolves to what happened so the caller can show the right toast.
export async function shareLink(title: string, url: string, text?: string): Promise<'shared' | 'copied' | 'cancelled'> {
  if (typeof navigator.share === 'function') {
    try { await navigator.share({ title, text, url }); return 'shared' }
    catch (e) { if ((e as DOMException)?.name === 'AbortError') return 'cancelled' } // closed the sheet
  }
  try { await navigator.clipboard.writeText(url) } catch { /* clipboard blocked: the toast still names the link */ }
  return 'copied'
}

/** BUY store link for a product (prototype address) */
export const buyProductUrl = (name: string) =>
  `https://buy.sell.app/store-m17/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`

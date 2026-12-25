// The BUY app inside Sell, showing the shop in shop.js.
import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BuyProvider, useBuy } from '@buy/engine.jsx'
import { CATEGORIES, OFFERS, PRODUCTS, STORE } from '@buy/data.js'
import { applyTheme, buildTheme } from '@buy/theme.js'
import App from '@buy/App.jsx'
import '@buy/styles/base.css'
import '@buy/styles/home.css'
import '@buy/styles/product.css'
import '@buy/styles/product2.css'
import '@buy/styles/variants.css'
import '@buy/styles/sheets.css'
import '@buy/styles/pay.css'
import '@buy/styles/cart.css'
import '@buy/styles/order.css'
import '@buy/styles/store.css'
import '@buy/styles/search.css'
import '@buy/styles/category.css'
import '@buy/styles/app.css'
import { frame, samplePid, shop } from './shop.js'
import './sell.css'
import './mouse.js'

// two phones share one tab: a page opened on a phone must not become a step of the browser's Back button
history.pushState = history.replaceState = () => {}

/** without a banner of its own, the shop gets one in its colour */
const plainBanner = hex => {
  const t = buildTheme(hex)
  return `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="412" height="220" preserveAspectRatio="none"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${t['--pk']}"/><stop offset="1" stop-color="${t['--r']}"/></linearGradient></defs><rect width="412" height="220" fill="url(#g)"/></svg>`)}`
}
const setColour = hex => {
  if (shop.products && !shop.banner) STORE.banners = [plainBanner(hex)]
  applyTheme(hex)
}
Object.assign(STORE, shop.store)
OFFERS.splice(0, OFFERS.length, ...shop.offers)
if (shop.products) { // the shop's own; else the BUY app's samples, one of each kind
  if (shop.banner) STORE.banners = [shop.banner]
  CATEGORIES.splice(0, CATEGORIES.length, ...shop.categories)
  PRODUCTS.splice(0, PRODUCTS.length, ...shop.products)
} else PRODUCTS.splice(0, PRODUCTS.length, ...PRODUCTS.filter((p, i, all) => all.findIndex(x => x.cat === p.cat && x.sub === p.sub) === i))
if (frame.buyColour) setColour(frame.buyColour)

/** Sell talks to the app through window.buyApp; the app tells which screen is showing with a "buypage" event
 *  and gives each placed order to Sell with a "buyorder" event. */
function Bridge() {
  const { S, A } = useBuy()
  const top = S.stack[S.stack.length - 1].n, order = S.orders[0]
  useEffect(() => { frame.dispatchEvent(new CustomEvent('buypage', { detail: top })) }, [top])
  useEffect(() => { if (order) frame.dispatchEvent(new CustomEvent('buyorder', { detail: order })) }, [order?.id])
  useEffect(() => {
    window.buyApp = {
      colour: hex => { setColour(hex); A.commit() },
      open: page => { if (S.sheet) A.close(); A.home(); if (page === 'product' && PRODUCTS.length) A.go('product', { pid: samplePid(PRODUCTS), instant: true }) },
      ordering: on => {
        document.documentElement.classList.toggle('no-orders', !on)
        if (!on) { S.cart = []; if (S.sheet) A.close(); if (!['home', 'search', 'category', 'product', 'store'].includes(S.stack[S.stack.length - 1].n)) A.home(); A.commit() }
      },
    }
    window.buyApp.ordering(frame.buyOrdering !== false)
    // Esc closes a sheet, then goes back; on the first screen, and with Ctrl, keys are for Sell
    const key = e => {
      if (e.key === 'Escape' && S.sheet) return A.close()
      if (e.key === 'Escape' && S.stack.length > 1) return A.back()
      if (e.key !== 'Escape' && !e.ctrlKey && !e.metaKey) return
      if (/^[acvxz]$/i.test(e.key)) return // copy, paste, undo
      const own = new window.parent.KeyboardEvent('keydown', { key: e.key, code: e.code, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, bubbles: true, cancelable: true })
      if (!window.parent.document.body.dispatchEvent(own)) e.preventDefault()
    }
    if (window.parent !== window) window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return null
}

createRoot(document.getElementById('root')).render(<BuyProvider><App /><Bridge /></BuyProvider>)

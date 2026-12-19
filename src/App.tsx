import { openDirect } from './screens/newbill/direct'
import { toggleInputMode, useInputMode } from './components/inputMode'
import Toast from './components/ui/Toast'
import { installPopupArrows } from './components/ui/arrowFields'
import { lazy, startTransition, Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { Nav, type Route } from './nav'
import { macKeys } from './components/platform'

// Each flow is its own chunk; all of them are fetched right after the first paint (see preload) so switching tabs
// never waits on a download / dev compile.
const LOAD = {
  home: () => import('./screens/home/Home'),
  newbill: () => import('./screens/newbill/NewBill'),
  products: () => import('./screens/products/Products'),
  orders: () => import('./screens/orders/Orders'),
  customers: () => import('./screens/customers/Customers'),
  reports: () => import('./screens/reports/Reports'),
  expenses: () => import('./screens/expenses/Expenses'),
  buystore: () => import('./screens/buystore/BuyStore'),
  offers: () => import('./screens/offers/Offers'),
  delivery: () => import('./screens/delivery/Delivery'),
  settings: () => import('./screens/settings/Settings'),
  welcome: () => import('./screens/onboarding/Onboarding'),
}
const preload = () => Object.values(LOAD).forEach(f => f())
const SettingsScreen = lazy(LOAD.settings)

const SCREENS: Record<Route, React.LazyExoticComponent<() => JSX.Element>> = {
  home: lazy(LOAD.home),
  newbill: lazy(LOAD.newbill),
  products: lazy(LOAD.products),
  orders: lazy(LOAD.orders),
  customers: lazy(LOAD.customers),
  reports: lazy(LOAD.reports),
  expenses: lazy(LOAD.expenses),
  buystore: lazy(LOAD.buystore),
  offers: lazy(LOAD.offers),
  delivery: lazy(LOAD.delivery),
  settings: SettingsScreen,
  help: SettingsScreen,
  welcome: lazy(LOAD.welcome),
}
type Page = Exclude<Route, 'newbill'>
const parse = (): Route => {
  const r = location.hash.replace('#/', '') as Route
  return r in SCREENS ? r : 'welcome' // a fresh start (no page in the address) opens onboarding
}

export default function App() {
  const [route, setRoute] = useState<Route>(parse)
  // New Order is a pop-up: keep the page it was opened from mounted behind it
  const [base, setBase] = useState<Page>(() => { const r = parse(); return r === 'newbill' ? 'home' : r })
  useEffect(() => { if (route !== 'newbill') setBase(route) }, [route])
  const [toast, setToast] = useState<null | 'productAdded'>(null)
  const inputMode = useInputMode()
  const [modeToast, setModeToast] = useState(false)
  const [addIntent, setAddIntent] = useState<Route | null>(null)
  const clearAddIntent = useCallback(() => setAddIntent(null), [])
  const go = (r: Route, opts?: { toast?: 'productAdded'; add?: boolean }) => {
    location.hash = '/' + r
    // a transition keeps the current page on screen until the next one is ready (no blank frame)
    startTransition(() => setRoute(r))
    if (opts?.toast) setToast(opts.toast)
    if (opts?.add) startTransition(() => setAddIntent(r))
  }
  useEffect(installPopupArrows, []) // arrows move between fields in every pop-up
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300))
    idle(preload)
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // browser-safe globals (never Ctrl+N): Alt N New order, Alt S Scan item, Alt Q Quick bill, Alt + New product (F2 / F4 / F8 still work).
      // Alt + letter by physical key, so Mac ⌥ (which types ˜ ß œ) matches too. New Order handles its own.
      // onboarding owns its keys
      if (location.hash === '#/newbill' || e.ctrlKey || e.metaKey || document.querySelector('[data-onboarding]')) return
      // Alt + (the +/= key or numpad +, by physical key so Mac ⌥= works): Add product, from any page with no pop-up open
      if (e.altKey) {
        if (e.shiftKey || document.querySelector('[data-overlay], [aria-modal]')) return
        if (e.code === 'Equal' || e.code === 'NumpadAdd') { e.preventDefault(); go('products', { add: true }) }
        else if (e.code === 'KeyN') { e.preventDefault(); go('newbill') }
        else if (e.code === 'KeyS' || e.code === 'KeyQ') { e.preventDefault(); openDirect(e.code === 'KeyS' ? 'scan' : 'quick'); go('newbill') }
        return
      }
      if (e.key === 'F2') { e.preventDefault(); go('newbill') }
      if (e.key === 'F4' || e.key === 'F8') { e.preventDefault(); openDirect(e.key === 'F4' ? 'scan' : 'quick'); go('newbill') }
    }
    // Ctrl + / (⌘ / on Mac): keyboard ↔ mouse mode, on every page and over pop-ups
    const onMode = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === '/' || e.code === 'Slash')) { e.preventDefault(); e.stopImmediatePropagation(); toggleInputMode(); setModeToast(true) }
    }
    window.addEventListener('keydown', onMode, true)
    const onHash = () => startTransition(() => setRoute(parse()))
    window.addEventListener('keydown', onKey)
    window.addEventListener('hashchange', onHash)
    return () => { window.removeEventListener('keydown', onMode, true); window.removeEventListener('keydown', onKey); window.removeEventListener('hashchange', onHash) }
  }, [])
  const page: Page = route === 'newbill' ? base : route
  // a new page shows up fully drawn (see data-page-enter in index.css) — no white fade on every sidebar switch
  useLayoutEffect(() => {
    const d = document.documentElement
    d.setAttribute('data-page-enter', '')
    const t = setTimeout(() => d.removeAttribute('data-page-enter'), 600)
    return () => clearTimeout(t)
  }, [page])
  const Screen = SCREENS[page]
  const NewOrder = SCREENS.newbill
  return (
    <Nav.Provider value={{ route, base, go, toast, dismissToast: () => setToast(null), addIntent, clearAddIntent }}>
      <Suspense fallback={null}><Screen key={page} /></Suspense>
      {route === 'newbill' && <Suspense fallback={null}><NewOrder /></Suspense>}
      {modeToast && <Toast key={inputMode} title={inputMode === 'keys' ? 'Keyboard mode on' : 'Mouse mode on'}
        detail={macKeys(inputMode === 'keys' ? 'Key hints shown · Ctrl / for mouse mode' : 'Key hints hidden · Ctrl / for keyboard mode')}
        onClose={() => setModeToast(false)} className="fixed z-[80]" style={route === 'newbill' ? { left: 24 } : undefined} />}
    </Nav.Provider>
  )
}

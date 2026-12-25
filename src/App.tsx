import { useBuyTheme } from './data/storeColour'
import { openDirect } from './screens/newbill/direct'
import { onBarcode } from './components/barcodeScanner'
import { onPhonePhoto } from './components/phonePhotos'
import { giveScan, onPhoneScan, phoneLinkOpen, showPhoneLink } from './components/phoneScanner'
import { toggleInputMode, useInputMode } from './components/inputMode'
import { useLang } from './i18n/i18n'
import PhoneLink from './components/PhoneLink'
import Sidebar from './components/Sidebar'
import Toast from './components/ui/Toast'
import { drawnAtOnce, fade } from './components/ui/fade'
import { DiscardWarning, leavePage, pageUnsaved } from './components/ui/discardGuard'
import Tooltip from './components/ui/Tooltip'
import { products } from './screens/products/store'
import type { Expense } from './screens/expenses/data'
import { addExpense as saveExpense } from './screens/expenses/store'
import { addCustomer } from './screens/customers/customersState'
import { addVendor } from './screens/vendors/vendorsState'
import { installPopupArrows } from './components/ui/arrowFields'
import { lazy, startTransition, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, Nav, StagePortal, type Route } from './nav'
import { macKeys } from './components/platform'

// Each flow is its own chunk; all of them are fetched right after the first paint (see preload) so switching tabs
// never waits on a download / dev compile.
const LOAD = {
  home: () => import('./screens/home/Home'),
  newbill: () => import('./screens/newbill/NewBill'),
  products: () => import('./screens/products/Products'),
  orders: () => import('./screens/orders/Orders'),
  customers: () => import('./screens/customers/Customers'),
  vendors: () => import('./screens/vendors/Vendors'),
  reports: () => import('./screens/reports/Reports'),
  expenses: () => import('./screens/expenses/Expenses'),
  buystore: () => import('./screens/buystore/BuyStore'),
  offers: () => import('./screens/offers/Offers'),
  delivery: () => import('./screens/delivery/Delivery'),
  settings: () => import('./screens/settings/Settings'),
  help: () => import('./screens/settings/Help'),
  welcome: () => import('./screens/onboarding/Onboarding').then(async m => { await m.ready; return m }),
  newstore: () => import('./screens/onboarding/Onboarding').then(async m => { await m.ready; return { default: m.NewStore } }),
}
/** pages already downloaded; they can be drawn in the same moment they are asked for */
const READY: Partial<Record<Route, () => JSX.Element>> = {}
const preload = () => (Object.keys(LOAD) as Route[]).forEach(r => LOAD[r]().then(m => { READY[r] = m.default }))
const SettingsScreen = lazy(LOAD.settings)
const AddProductModal = lazy(() => import('./screens/products/addproduct/AddProductModal'))
const AddExpense = lazy(() => import('./screens/expenses/AddExpense'))
const PoCreated = lazy(() => import('./screens/expenses/PoCreated'))
const AddCustomerModal = lazy(() => import('./screens/customers/AddCustomerModal'))
const AddVendorModal = lazy(() => import('./screens/vendors/AddVendorModal'))

const SCREENS: Record<Route, React.LazyExoticComponent<() => JSX.Element>> = {
  home: lazy(LOAD.home),
  newbill: lazy(LOAD.newbill),
  products: lazy(LOAD.products),
  orders: lazy(LOAD.orders),
  customers: lazy(LOAD.customers),
  vendors: lazy(LOAD.vendors),
  reports: lazy(LOAD.reports),
  expenses: lazy(LOAD.expenses),
  buystore: lazy(LOAD.buystore),
  offers: lazy(LOAD.offers),
  delivery: lazy(LOAD.delivery),
  settings: SettingsScreen,
  help: lazy(LOAD.help),
  welcome: lazy(LOAD.welcome),
  newstore: lazy(LOAD.newstore),
}
const NOT_ADDED = '/icons/info-circle.svg'
type Page = Exclude<Route, 'newbill'>
/** these fill the window, with no sidebar */
const FULL: Page[] = ['help', 'welcome', 'newstore']
const parse = (): Route => {
  const r = location.hash.replace('#/', '') as Route
  return r in SCREENS ? r : 'welcome' // a fresh start (no page in the address) opens onboarding
}
LOAD[parse()]() // the first page downloads together with the language

export default function App() {
  useBuyTheme()
  useLang() // a new language draws every screen again, with what was typed and opened kept
  const [route, setRoute] = useState<Route>(parse)
  // New Order is a pop-up: keep the page it was opened from mounted behind it
  const [base, setBase] = useState<Page>(() => { const r = parse(); return r === 'newbill' ? 'home' : r })
  useEffect(() => { if (route !== 'newbill') setBase(route) }, [route])
  const [toast, setToast] = useState<null | 'productAdded'>(null)
  const inputMode = useInputMode()
  const [modeToast, setModeToast] = useState(false)
  // Alt + away from Products: the Add product sheet opens over the current screen (it stays put behind)
  // Alt + product · Alt E expense · Alt U customer: on their own page the page's sheet opens; anywhere else the
  // sheet opens over the current screen, which stays put behind it
  const [quickAdd, setQuickAdd] = useState<null | 'product' | 'expense' | 'customer' | 'vendor'>(null)
  const [expenseAmount, setExpenseAmount] = useState<string>()
  const addExpense = (amount?: string) => { setExpenseAmount(amount); setQuickAdd('expense') }
  const [addedName, setAddedName] = useState<{ title: string; detail: string; icon?: string } | null>(null)
  const [poDone, setPoDone] = useState<Expense | null>(null)
  const [addIntent, setAddIntent] = useState<Route | null>(null)
  const clearAddIntent = useCallback(() => setAddIntent(null), [])
  const shown = useRef(route)
  const here = useRef<Page>(base)
  const show = useCallback((r: Route) => {
    if (r === shown.current) return
    // in or out of a page that fills the window (onboarding, Help): the whole screen fades over
    const whole = r !== 'newbill' && !!READY[r] && FULL.includes(r) !== FULL.includes(shown.current as Page)
    shown.current = r
    if (whole) fade(() => setRoute(r))
    // a transition keeps the current page on screen until the next one is ready (no blank frame)
    else startTransition(() => setRoute(r))
  }, [])
  const go = (r: Route, opts?: { toast?: 'productAdded'; add?: boolean }) => {
    if (r !== 'newbill' && r !== here.current) leavePage(() => goNow(r, opts)); else goNow(r, opts) // New Order keeps the page behind it
  }
  const goNow = (r: Route, opts?: { toast?: 'productAdded'; add?: boolean }) => {
    location.hash = '/' + r
    show(r)
    if (opts?.toast) setToast(opts.toast)
    if (opts?.add) startTransition(() => setAddIntent(r))
  }
  useEffect(installPopupArrows, []) // arrows move between fields in every pop-up
  // a barcode scanned on any app page (not in a field or pop-up): the page takes it (Products finds the product),
  // otherwise Scan item opens with that product on the bill
  useEffect(() => onBarcode(code => {
    const r = parse()
    if (r === 'welcome' || r === 'newbill' || document.querySelector('[data-onboarding]') || giveScan(code)) return
    openDirect('scan', code); go('newbill')
  }), [])
  // the same from the phone app, which can also arrive while a pop-up is open
  useEffect(() => onPhoneScan({
    open: code => {
      const r = parse()
      if (r === 'welcome' || r === 'newbill' || document.querySelector('[data-onboarding], [aria-modal], [data-overlay]')) return false
      openDirect('scan', code); go('newbill')
      return true
    },
    blocked: () => setAddedName({ title: 'Scan not added', detail: 'Finish or close what is open, then scan again', icon: NOT_ADDED }),
  }), [])
  // a photo from the phone: on Home and Products, Add product opens with it. On other pages it is only taken by an open Add product or photo sheet
  const quickOpen = useRef(quickAdd)
  quickOpen.current = quickAdd
  useEffect(() => onPhonePhoto({
    open: () => {
      const page = parse()
      if ((page !== 'home' && page !== 'products') || document.querySelector('[data-onboarding]')) return false
      if (quickOpen.current === 'product') return true // still opening
      if (phoneLinkOpen()) showPhoneLink(false)
      else if (document.querySelector('[data-overlay], [aria-modal]')) return false
      document.dispatchEvent(new MouseEvent('mousedown')) // as a click outside: closes Notifications or the profile menu
      if (page === 'products') go(page, { add: true }); else setQuickAdd('product')
      return true
    },
    refused: () => setAddedName({ title: 'Photo not added', detail: 'Open Add product, then send it again', icon: NOT_ADDED }),
    taken: () => setAddedName(null), // an earlier "not added" is out of date
  }), [])
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300))
    idle(preload)
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // browser-safe globals (never Ctrl+N): B / Alt N New order, S / Alt S Scan item, Q / Alt Q Quick bill, Alt + New product (F2 / F4 / F8 still work).
      // Alt + letter by physical key, so Mac ⌥ (which types ˜ ß œ) matches too. New Order handles its own.
      // onboarding owns its keys
      if (location.hash === '#/newbill' || e.ctrlKey || e.metaKey || document.querySelector('[data-onboarding]')) return
      // Alt + (the +/= key or numpad +, by physical key so Mac ⌥= works): Add product, from any page with no pop-up open
      if (e.altKey) {
        if (e.shiftKey || document.querySelector('[data-overlay], [aria-modal]')) return
        const quick = ({ Equal: 'products', NumpadAdd: 'products', KeyE: 'expenses', KeyU: 'customers', KeyV: 'vendors' } as Record<string, Route>)[e.code]
        if (quick) {
          e.preventDefault()
          if (location.hash === '#/' + quick) go(quick, { add: true })
          else setQuickAdd(quick === 'products' ? 'product' : quick === 'expenses' ? 'expense' : quick === 'vendors' ? 'vendor' : 'customer')
        }
        else if (e.code === 'KeyN') { e.preventDefault(); go('newbill') }
        else if (e.code === 'KeyS' || e.code === 'KeyQ') { e.preventDefault(); openDirect(e.code === 'KeyS' ? 'scan' : 'quick'); go('newbill') }
        return
      }
      // single keys (outside text fields and pop-ups): B New Order (N already means "new" on Customers / Expenses /
      // Offers), S Scan item, Q Quick bill. Physical key, so other keyboard layouts match too.
      const typing = (e.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable="true"]')
      if (!e.defaultPrevented && !e.shiftKey && !typing && !document.querySelector('[data-overlay], [aria-modal]')) {
        if (e.code === 'KeyB') { e.preventDefault(); go('newbill'); return }
        if (e.code === 'KeyS' || e.code === 'KeyQ') { e.preventDefault(); openDirect(e.code === 'KeyS' ? 'scan' : 'quick'); go('newbill'); return }
      }
      if (document.querySelector('[data-overlay], [aria-modal]')) return // an open pop-up (Add product…) is never left by accident
      if (e.key === 'F2') { e.preventDefault(); go('newbill') }
      if (e.key === 'F4' || e.key === 'F8') { e.preventDefault(); openDirect(e.key === 'F4' ? 'scan' : 'quick'); go('newbill') }
    }
    // Ctrl + / (⌘ / on Mac): keyboard ↔ mouse mode, on every page and over pop-ups
    const onMode = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === '/' || e.code === 'Slash')) { e.preventDefault(); e.stopImmediatePropagation(); toggleInputMode(); setModeToast(true) }
    }
    window.addEventListener('keydown', onMode, true)
    // the browser's own Back: a page with unsaved changes stays until the owner has answered
    const onHash = () => {
      const r = parse()
      if (r === shown.current) return
      if (r === 'newbill' || r === here.current || !pageUnsaved()) return show(r)
      location.hash = '/' + shown.current
      leavePage(() => { location.hash = '/' + r; show(r) })
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('hashchange', onHash)
    return () => { window.removeEventListener('keydown', onMode, true); window.removeEventListener('keydown', onKey); window.removeEventListener('hashchange', onHash) }
  }, [])
  const page: Page = route === 'newbill' ? base : route
  here.current = page
  // a new page shows up fully drawn (see data-page-enter in index.css) — no white fade on every sidebar switch
  useLayoutEffect(drawnAtOnce, [page])
  const Screen = useMemo(() => READY[page] ?? SCREENS[page], [page])
  const NewOrder = SCREENS.newbill
  return (
    <Nav.Provider value={{ route, base, go, toast, dismissToast: () => setToast(null), addIntent, clearAddIntent, addExpense, addProduct: () => setQuickAdd('product') }}>
      <Canvas side={!FULL.includes(page) && <Sidebar />}>
        {/* one sidebar for every page: it stays while the page beside it changes */}
        <Suspense fallback={null}><Screen key={page} /></Suspense>
      </Canvas>
      {route === 'newbill' && <Suspense fallback={null}><NewOrder /></Suspense>}
      {/* the quick sheets live outside the page's canvas; an overlay one gives them the real window size, so
          FrameBox can centre them and shrink them to fit (they still portal into the page's own pop-up layer) */}
      {(quickAdd || poDone) && <Canvas overlay height={1032}>
      <Suspense fallback={null}>
        {quickAdd === 'product' && (
          <AddProductModal onClose={() => setQuickAdd(null)}
            onSave={draft => {
              setQuickAdd(null)
              import('./screens/products/fromDraft').then(m => {
                const p = m.productFromDraft(draft); products.set(l => [p, ...l])
                setAddedName({ title: 'Product added', detail: `${p.name} · see it in Products` })
              })
            }} />
        )}
        {quickAdd === 'expense' && (
          <AddExpense amount={expenseAmount} onClose={() => { setQuickAdd(null); setExpenseAmount(undefined) }}
            onSave={d => {
              const x = saveExpense(d)
              if (x.po) setPoDone(x); else setAddedName({ title: 'Expense saved', detail: `₹${x.amount.toLocaleString('en-IN')} · see it in Expenses` })
            }} />
        )}
        {quickAdd === 'customer' && (
<StagePortal>
          <AddCustomerModal onClose={() => setQuickAdd(null)}
            onSave={input => { const c = addCustomer(input); setQuickAdd(null); setAddedName({ title: 'Customer added', detail: c.name }) }} />
          </StagePortal>
        )}
        {quickAdd === 'vendor' && (
          <StagePortal>
            <AddVendorModal onClose={() => setQuickAdd(null)}
              onSave={input => { const v = addVendor(input); setQuickAdd(null); setAddedName({ title: 'Vendor added', detail: v.name }) }} />
          </StagePortal>
        )}
        {poDone && <StagePortal><PoCreated po={poDone} onClose={() => setPoDone(null)} /></StagePortal>}
      </Suspense>
      </Canvas>}
      {addedName && <Toast key={addedName.title + addedName.detail} title={addedName.title} detail={addedName.detail} icon={addedName.icon} onClose={() => setAddedName(null)} className="fixed z-[80]" />}
      <PhoneLink />
      <DiscardWarning />
      <Tooltip />
      {modeToast && <Toast key={inputMode} title={inputMode === 'keys' ? 'Shortcuts shown' : 'Shortcuts hidden'}
        detail={macKeys(inputMode === 'keys' ? 'Press Ctrl / to hide them' : 'They still work · Ctrl / shows them')}
        onClose={() => setModeToast(false)} className="fixed z-[80]" style={route === 'newbill' ? { left: 24 } : undefined} />}
    </Nav.Provider>
  )
}

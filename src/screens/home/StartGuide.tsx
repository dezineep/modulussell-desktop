// Home · Step-by-step start guide for a shop just set up: first product → first bill → UPI ID → BUY store → a product on it → first online order.
// Before the first bill it is the whole page (there are no figures to show yet); after it, one line at the top until every step is done.
// The step in hand is the first one not done. Another step can be looked at by pressing it. Keys: ↑ ↓ steps · Enter the main button.
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { StagePortal, useNav } from '../../nav'
import { NEW_SHOP, WAITING_SHOP, setPractice } from '../../data/fresh'
import { createStore } from '../../data/store'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { BillsArt, OffersArt, OnlineOrdersArt, ProductsArt, StoreArt, UpiArt } from '../../components/ui/EmptyArt'
import Toast from '../../components/ui/Toast'
import BulkAddButton from '../products/bulkadd/BulkAddButton'
import { openDirect } from '../newbill/direct'
import { products } from '../products/store'
import { useSettingsState } from '../settings/settingsState'
import { onlineOrders } from '../orders/store'
import { ordersOpen } from '../orders/openFilter'
import { shareStore, useBuyStoreState } from '../buystore/buystoreState'
import { openStorePreview } from '../buystore/openPreview'
import { isOnBuy } from '../buystore/buyShop'
import { editProductOpen } from '../products/openFilter'
import { useDay } from './data'

const AddUpiSheet = lazy(() => import('../../components/AddUpiSheet'))

/** what the step's button does, and its words */
const LABEL = {
  addProduct: 'Add product', quickBill: 'Quick bill', newBill: 'New Order (Bill)', addUpi: 'Add UPI ID', setUpStore: 'Set up BUY Store', openStore: 'See my store',
  putOnBuy: 'Put on BUY', seeOrder: 'See the order', share: 'Share my store',
}
type Step = { title: string; sub: string; text: string; art: ReactNode; done: boolean; does: keyof typeof LABEL }
const hidden = createStore(false)

/** null: nothing to guide (a shop already running, every step done, or closed by the owner) */
export function useGuide() {
  const { never } = useDay(), { storeDetails } = useSettingsState(), { phase } = useBuyStoreState()
  const list = products.use(), online = onlineOrders.use(), off = hidden.use()
  const noStore = phase === 'first', waiting = online.some(o => o.status === 'Awaiting'), onBuy = list.some(isOnBuy)
  const steps: Step[] = [
    { title: 'Add your first product', sub: 'Name, price and category', text: 'Add what you sell once, then bill it in one tap.', art: <ProductsArt />, done: list.length > 0, does: 'addProduct' },
    { title: 'Make your first bill', sub: 'Print it or send it on WhatsApp', art: <BillsArt />, done: !never, ...(list.length
      ? { text: 'Pick the product, take the money, then print or share the bill.', does: 'newBill' }
      : { text: 'Add a product first, or bill only an amount with Quick bill.', does: 'quickBill' }) },
    { title: 'Add your UPI ID', sub: 'Customers pay by scanning a QR', text: 'Each bill shows a QR with its amount. The money goes straight to your bank.', art: <UpiArt />, done: !!storeDetails.upiId, does: 'addUpi' },
    { title: 'Open your BUY store', sub: 'Get orders from home, for free', text: 'Customers order from home and their orders come straight to you.', art: <StoreArt />, done: !noStore, does: 'setUpStore' },
    { title: 'Put a product on BUY', sub: 'With a photo and its stock', text: 'Add a photo and the stock, then switch on Feature on BUY. Customers can order it at once.', art: <OffersArt />, done: onBuy, does: list.length ? 'putOnBuy' : 'addProduct' },
    { title: 'Take your first online order', sub: 'Confirm it, pack it, hand it over', art: <OnlineOrdersArt />, done: online.length > 0 && !waiting, ...(
      noStore ? { text: 'Open your BUY store first. Then orders come to your Orders page.', does: 'setUpStore' }
      : phase === 'review' ? { text: 'We are checking your store. It opens in 1 to 2 days, then orders come to your Orders page.', does: 'openStore' }
      : waiting ? { text: 'An order is waiting for you. Confirm it, then pack it.', does: 'seeOrder' }
      : { text: 'Send your store link to customers, or place a test order yourself to see how it works.', does: 'share' }) },
  ]
  if (!(NEW_SHOP || never) || steps.every(s => s.done) || (off && !never)) return null
  return { steps, done: steps.filter(s => s.done).length, whole: never }
}
type Guide = NonNullable<ReturnType<typeof useGuide>>

const Progress = ({ done, of, className = '' }: { done: number; of: number; className?: string }) => (
  <div className={`h-[8px] overflow-hidden rounded-[8px] bg-neutral-120 ${className}`}>
    <div className="h-full rounded-[8px] bg-brand transition-[width] duration-500" style={{ width: `${(done / of) * 100}%` }} />
  </div>
)

export default function StartGuide({ guide }: { guide: Guide }) {
  const { go, addProduct } = useNav()
  const { steps, done, whole } = guide
  const next = steps.findIndex(s => !s.done)
  const [picked, setPicked] = useState<number | null>(null)
  useEffect(() => setPicked(null), [done]) // a step just finished: on to the next one
  const at = picked ?? next, step = steps[at]
  const [upi, setUpi] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const label = LABEL[step.does], testOrder = step.does === 'share' && !step.done
  const act = () => ({
    addProduct,
    newBill: () => go('newbill'), quickBill: () => { openDirect('quick'); go('newbill') },
    addUpi: () => setUpi(true),
    setUpStore: () => go('buystore'), openStore: () => go('buystore'),
    putOnBuy: () => { editProductOpen.ask(products.get()[0].id); go('products') },
    seeOrder: () => { ordersOpen.ask('Pending'); go('orders') },
    share: () => { shareStore().then(r => r === 'copied' && setToast('Store link copied')) },
  })[step.does]()
  const placeTest = () => { openStorePreview(); go('buystore') }

  const keys = useRef({ act, at, done: step.done })
  keys.current = { act, at, done: step.done }
  useEffect(() => {
    if (!whole) return
    const k = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || document.querySelector('[aria-modal], [data-overlay]')) return
      const t = e.target instanceof Element ? e.target : null
      if (t?.closest('input, textarea, select')) return
      const move = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      if (move) { e.preventDefault(); e.stopPropagation(); setPicked(Math.max(0, Math.min(steps.length - 1, keys.current.at + move))) }
      else if (e.key === 'Enter' && !t?.closest('button, a') && !keys.current.done) { e.preventDefault(); keys.current.act() }
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [whole])

  const popups = <>
    {upi && <StagePortal><Suspense fallback={null}>
      <AddUpiSheet onClose={() => setUpi(false)} onAdded={() => { setUpi(false); setToast('UPI ID added') }} />
    </Suspense></StagePortal>}
    {toast && <StagePortal><Toast title={toast} onClose={() => setToast(null)} /></StagePortal>}
  </>

  if (!whole) return (
    <div className="flex w-full items-center gap-[16px] rounded-[16px] border border-default bg-surface p-[16px]">
      <div className="flex w-[160px] shrink-0 flex-col gap-[8px]">
        <p className="text-body-small leading-[1.2] text-tertiary">{done} of {steps.length} steps done</p>
        <Progress done={done} of={steps.length} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <p className="text-body-medium font-medium leading-[1.2] text-primary">{step.title}</p>
        <p className="truncate text-body-small leading-[1.2] text-tertiary">{step.sub}</p>
      </div>
      <div className="flex shrink-0 gap-[8px]">
        {testOrder && <Button size="md" variant="secondary" onClick={placeTest}>Place a test order</Button>}
        <Button size="md" onClick={act}>{label}</Button>
      </div>
      <button type="button" aria-label="Hide the guide" title="Hide the guide" onClick={() => hidden.set(true)} className="press flex size-[32px] shrink-0 items-center justify-center rounded-full hover:bg-neutral-50">
        <img alt="" className="block size-[16px]" src="/icons/close.svg" />
      </button>
      {popups}
    </div>
  )

  return (
    <div className="flex min-h-[421px] w-full overflow-clip rounded-[16px] border border-default bg-surface">
      <div className="flex w-[400px] shrink-0 flex-col gap-[16px] border-r border-default p-[16px]">
        <div className="flex flex-col gap-[8px] px-[16px] pt-[8px]">
          <div className="flex items-baseline justify-between gap-[8px]">
            <p className="text-heading-h3 font-medium leading-[1.2] text-ink">Start selling in {steps.length} steps</p>
            {done > 0 && <p className="shrink-0 text-body-small leading-[1.2] text-tertiary">{done} of {steps.length} done</p>}
          </div>
          <Progress done={done} of={steps.length} className="w-full" />
        </div>
        <ol className="flex flex-1 flex-col justify-between gap-[4px]">
          {steps.map((s, i) => (
            <li key={s.title}>
              <button type="button" aria-current={i === at ? 'step' : undefined} onClick={() => setPicked(i)}
                className={`flex w-full items-center gap-[16px] rounded-[16px] p-[16px] text-left transition-colors ${i === at ? 'bg-brand-subtle' : 'hover:bg-neutral-50'}`}>
                <span className={`flex size-[32px] shrink-0 items-center justify-center rounded-full text-body-medium font-medium ${s.done ? 'bg-success-600' : i === at ? 'bg-brand text-inverse' : 'bg-brand/8 text-brand'}`}>
                  {s.done ? <img alt="Done" className="pop-in block size-[16px] brightness-0 invert" src="/icons/tick.svg" /> : i + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-[4px] leading-[1.2]">
                  <span className={`text-body-medium font-medium ${s.done ? 'text-tertiary' : 'text-primary'}`}>{s.title}</span>
                  <span className="text-body-small text-tertiary">{s.sub}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div key={step.title} className="flex min-w-0 flex-1 p-[16px]">
        <EmptyState inCard art={step.art} title={step.title} text={step.done ? 'This step is done.' : step.text}>
          {!step.done && <Button size="md" keys="Enter" onClick={act}>{label}</Button>}
          {at === 0 && <BulkAddButton onAdded={ids => setToast(ids.length === 1 ? '1 product added' : `${ids.length} products added`)} />}
          {testOrder && <Button size="md" variant="secondary" onClick={placeTest}>Place a test order</Button>}
        </EmptyState>
      </div>
      {popups}
    </div>
  )
}

/** On top of the demo shop's Home: whose shop this is, and the way back to one's own */
export const DemoLine = () => WAITING_SHOP && (
  <div className="flex w-full items-center gap-[16px] rounded-[16px] bg-brand-subtle p-[16px]">
    <p className="min-w-0 flex-1 text-body-medium leading-[1.2] text-brand">You are in the demo shop. Try anything, your own shop stays as it is.</p>
    <Button size="md" onClick={() => setPractice(false)}>Go to my shop</Button>
  </div>
)

/** Under the guide: the practice shop, for an owner who wants to look around first */
export const TryDemo = () => NEW_SHOP && (
  <p className="text-center text-body-small text-muted">New to Sell? <button type="button" onClick={() => setPractice(true)} className="press font-medium text-brand hover:underline">Explore the demo shop</button> with sample products and bills</p>
)

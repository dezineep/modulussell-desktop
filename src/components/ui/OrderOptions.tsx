// Order options (Figma 06g 3463:62060 chip + 3463:62392 menu): "Options ▾" in the Bill paid / Order details header.
// O (or a click) opens it; ↑ ↓ move, Enter picks, Esc closes just the menu. The rows open (section 3465:62419):
// 06h Edit order (the Checkout page in edit mode), 06k Return items, 06l Cancel this order; each ends in a toast.
// From Bill paid, a saved edit or a cancel ends that bill, so onNewOrder takes the toast to a fresh New Order.
import { useEffect, useRef, useState } from 'react'
import { StagePortal } from '../../nav'
import Toast, { type ToastNote } from './Toast'
import Kbd from './Kbd'
import { paidLine } from '../../screens/newbill/payments'
import { owedOn } from '../../screens/customers/customersState'
import CheckoutFlow from '../../screens/newbill/checkout/CheckoutFlow'
import ReturnItemsPage from '../../screens/orders/ReturnItemsPage'
import { CancelPopup } from '../../screens/orders/CancelPopup'
import { refundName } from '../../screens/orders/refund'
import { rupees, type Cart } from '../../screens/newbill/data'
import { bills } from '../../data/bills'
import { cancelBill, returnItems } from '../../screens/newbill/saveBill'

const ICON = {
  options: '/figma/e6526cc7-807b-42bc-8b27-56480b0b644e.svg',
  chevron: '/figma/e02c4c52-f4a4-476b-abe8-7456585f2a89.svg',
  edit: '/figma/opt-edit.svg',
  ret: '/figma/opt-return.svg',
  cancel: '/figma/opt-cancel.svg',
}

type Flow = 'edit' | 'return' | 'cancel'

export default function OrderOptions({ amount: billed, orderNo, paidBy, cart: cartIn, onChange, onNewOrder }: {
  /** what the customer paid */
  amount: number; orderNo: string; paidBy: string
  /** the bill's lines */
  cart?: Cart
  /** just before Edit or Return: a sample order is kept as a real bill first */
  onChange?: () => void
  /** Bill paid: after Edit or Cancel, start a new order and show the toast there */
  onNewOrder?: (note: ToastNote) => void
}) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const [flow, setFlow] = useState<Flow | null>(null)
  const [cart, setCart] = useState<Cart>({})
  const [toast, setToast] = useState<ToastNote | null>(null)
  // a bill made here: what is left of it after an edit or a return
  const saved = bills.use().find(b => b.id === orderNo)
  const amount = saved ? saved.amount - saved.returned.amount : billed
  // still due on it: not money to give back, it only comes off the customer's dues
  const owed = saved ? owedOn(saved) : 0, got = amount - owed
  const lines = saved?.cart ?? cartIn ?? {}
  const rows: { id: Flow; icon: string; title: string; sub: string; red?: boolean }[] = [
    { id: 'edit', icon: ICON.edit, title: 'Edit order', sub: 'Change qty, weight, customer or discount' },
    { id: 'return', icon: ICON.ret, title: 'Return items', sub: 'Take back some items' },
    { id: 'cancel', icon: ICON.cancel, title: 'Cancel order', sub: got > 0 ? `Cancel the whole bill and refund ${rupees(got)}` : 'Cancel the whole bill', red: true },
  ]
  const pick = (f: Flow) => { setOpen(false); setCart({ ...lines }); if (f !== 'cancel') onChange?.(); setFlow(f) }
  const finish = (title: string) => (detail: string) => { setFlow(null); setToast({ title, detail }) }
  const end = (title: string) => (detail: string) => onNewOrder ? onNewOrder({ title, detail }) : finish(title)(detail)

  // capture phase + stopImmediatePropagation: while open, the pop-up underneath never sees these keys
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = e => {
    if (flow || e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key.toLowerCase()
    const act: Record<string, () => void> = open
      ? { escape: () => setOpen(false), o: () => setOpen(false), arrowdown: () => setHi(h => Math.min(h + 1, rows.length - 1)), arrowup: () => setHi(h => Math.max(h - 1, 0)), enter: () => pick(rows[hi].id) }
      : { o: () => { setHi(0); setOpen(true) } }
    if (!act[k]) return
    e.preventDefault(); e.stopImmediatePropagation()
    act[k]()
  }
  useEffect(() => {
    const h = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [])

  const subtitle = paidLine(orderNo, amount, paidBy, owed)
  const back = () => setFlow(null)
  const items = Object.keys(lines).length

  return (
    <div className="relative shrink-0">
      <button type="button" aria-haspopup="menu" aria-expanded={open} title="Options (O)" onClick={() => { setHi(0); setOpen(o => !o) }}
        className="press flex h-[42px] cursor-pointer items-center gap-[8px] rounded-[50px] bg-brand/10 hover:bg-brand/16 px-[16px] py-[8px] outline-none">
        <img alt="" className="block size-[20px]" src={ICON.options} />
        <span className="whitespace-nowrap text-body-small-plus font-medium leading-[normal] text-brand">Options</span>
        <Kbd>O</Kbd>
        <img alt="" className={`block size-[16px] transition-transform duration-150 ${open ? 'rotate-180' : ''}`} src={ICON.chevron} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-[1]" onClick={() => setOpen(false)} />
          {/* data-popup: the pop-up underneath ignores Enter / Esc while the menu is open */}
          <div role="menu" data-popup className="pop-in absolute right-0 top-[50px] z-[2] flex w-[400px] flex-col rounded-[15px] border border-default bg-surface px-[8px] py-[4px] shadow-[0_8px_24px_--alpha(var(--color-black)/8%)]">
            {rows.map((r, i) => (
              <button key={r.id} type="button" role="menuitem" onMouseEnter={() => setHi(i)} onClick={() => pick(r.id)}
                className={`flex items-center gap-[8px] rounded-[12px] p-[8px] my-[4px] text-left outline-none ${i === hi ? 'bg-brand-tint' : ''} ${i > 0 ? 'relative before:absolute before:inset-x-0 before:-top-[4px] before:border-t before:border-dashed before:border-default' : ''}`}>
                <img alt="" className="block size-[24px] shrink-0" src={r.icon} />
                <span className="flex min-w-px flex-1 flex-col gap-[4px]">
                  <span className={`text-body-large font-medium leading-[1.2] ${r.red ? 'text-danger-570' : 'text-neutral-740'}`}>{r.title}</span>
                  <span className="text-body-small leading-[1.3] text-muted">{r.sub}</span>
                </span>
                {i === hi && <span data-kbd className="shrink-0 rounded-[4px] border border-strong px-[4px] py-[2px] text-caption-plus leading-[14px] text-secondary">Enter</span>}
              </button>
            ))}
          </div>
        </>
      )}
      {flow && flow !== 'cancel' && (
        <StagePortal>
          {/* data-popup: Bill paid / Order details underneath ignore the keys while this page is open */}
          <div data-popup className="absolute inset-0 z-[70]">
            {flow === 'edit'
              ? <CheckoutFlow cart={cart} setCart={setCart} onClose={back} onDone={back} edit={{ orderNo, by: paidBy, onSaved: end('Order updated') }} />
              : <ReturnItemsPage cart={cart} paid={amount} owed={owed} subtitle={subtitle} onClose={back} onDone={(detail, back, refund, note) => { returnItems(orderNo, back, refund, note); finish('Items returned')(detail) }} />}
          </div>
        </StagePortal>
      )}
      {flow === 'cancel' && (
        <CancelPopup title="Cancel this order?" subtitle={subtitle} keepLabel="Keep order" total={got} offDues={owed} onKeep={back}
          note={`The bill is marked cancelled and all ${items} items go back to stock. You can’t undo this.`}
          onConfirm={by => { cancelBill(orderNo); end('Order cancelled')(`${got > 0 ? `Refund ${rupees(got)} by ${refundName(by)} · ` : ''}items back in stock`) }} />
      )}
      {toast && <StagePortal><Toast key={toast.detail} title={toast.title} detail={toast.detail} onClose={() => setToast(null)} /></StagePortal>}
    </div>
  )
}

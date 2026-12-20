// 05 · Orders · Online (Figma 3157:28103) and 05c (3432:58250) rows selected → bulk bar
// (Assign delivery partner / Mark as dispatched).
// Row click → 05b OnlineOrderDetails; "Assign delivery partner" → 05d/05e AssignPartnerFlow (both owned by online/).
import { exportOnline } from './sheet'
import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react'
import { StagePortal } from '../../nav'
import { CancelPopup, ONLINE_CANCEL_REASONS } from './CancelPopup'
import {
  AmountCell, BulkBar, FiltersRow, IdCell, OrdersPage, OrdersTable, StatusPill, TableFooter, TwoLine, WithLead, type Column,
} from './OrdersViews'
import { useSelection } from './useSelection'
import { useRowKeys } from './useRowKeys'
import { ICON } from './assets'
import { initials, rupees, type OnlineOrder, type OnlineStatus } from './data'
import type { OnlineOrderSummary } from './online/OnlineOrderDetails'

// Pop-ups owned by online/ — each brings its own Overlay + FrameBox.
const OnlineOrderDetails = lazy(() => import('./online/OnlineOrderDetails'))
const AssignPartnerFlow = lazy(() => import('./online/AssignPartnerFlow'))

const PILL = 'px-[8px] py-[4px]'
const STATUS: Record<OnlineStatus, { label: string; icon: string; tone: string }> = {
  Awaiting: { label: 'Awaiting Confirmation', icon: ICON.awaiting, tone: `${PILL} bg-[rgba(204,154,2,0.08)] text-[#de9f00]` },
  Packed: { label: 'Packed', icon: ICON.packed, tone: `${PILL} bg-[rgba(38,31,142,0.1)] text-[#261f8e]` },
  'On the way': { label: 'On the Way', icon: ICON.onTheWay, tone: `${PILL} bg-[rgba(38,31,142,0.1)] text-[#261f8e]` },
  Delivered: { label: 'Delivered', icon: ICON.delivered, tone: `${PILL} bg-[rgba(0,189,16,0.1)] text-[#00bd10]` },
  Cancelled: { label: 'Cancelled', icon: ICON.cancelCircle, tone: `${PILL} bg-[rgba(199,41,41,0.1)] text-[#c72929]` },
}

/** Filter chip → statuses it shows ("Pending" = awaiting confirmation, "Dispatched" = on the way). */
const FILTERS = ['All', 'Pending', 'Packed', 'Dispatched', 'Delivered', 'Cancelled'] as const
type Filter = (typeof FILTERS)[number]
const FILTER_STATUS: Record<Exclude<Filter, 'All'>, OnlineStatus> = {
  Pending: 'Awaiting', Packed: 'Packed', Dispatched: 'On the way', Delivered: 'Delivered', Cancelled: 'Cancelled',
}
const matches = (o: OnlineOrder, f: Filter) => f === 'All' || o.status === FILTER_STATUS[f]

/** Order still to be handed over (can be assigned / dispatched). */
const dispatchable = (o: OnlineOrder) => o.status === 'Awaiting' || o.status === 'Packed'

function Avatar({ name }: { name: string }) {
  return (
    <div className="bg-[rgba(33,27,126,0.06)] flex items-center justify-center rounded-[16px] shrink-0 size-[32px]">
      <p className="font-medium leading-[normal] text-[#261f8e] text-[12px] whitespace-nowrap">{initials(name)}</p>
    </div>
  )
}

function DeliveryCell({ type }: { type: string }) {
  return (
    <div className="flex gap-[4px] items-center">
      <img alt="" className="block size-[14px]" src={ICON.delivery} />
      <p className="font-medium leading-[1.1] text-[#404040] text-[12px] tracking-[-0.12px] whitespace-nowrap">{type}</p>
    </div>
  )
}

/** Figma cells: Order 140 · Customer fill · Items 150 · Delivery 150 · Payment 120 · Status 160 · Amount 90. */
const COLS: Column<OnlineOrder>[] = [
  { head: 'Order', width: '140px', cell: o => <IdCell id={o.id} time={o.time} /> },
  { head: 'Customer', width: 'minmax(0,1fr)', cell: o => <WithLead lead={<Avatar name={o.customer} />}><TwoLine main={o.customer} sub={o.address} /></WithLead> },
  { head: 'Items', width: '150px', cell: o => <TwoLine main={`${o.items} ${o.items === 1 ? 'item' : 'items'}`} sub={o.itemsDetail} /> },
  { head: 'Delivery', width: '150px', cell: o => <DeliveryCell type={o.delivery} /> },
  { head: 'Payment', width: '120px', cell: o => <TwoLine main={o.pay === 'Paid' ? 'Paid' : 'Cash on delivery'} sub={o.pay === 'Paid' ? 'Razorpay · UPI' : o.status === 'Delivered' ? 'Cash collected' : o.status === 'Cancelled' ? 'Not collected' : `Collect ${rupees(o.amount)}`} /> },
  { head: 'Status', width: '160px', cell: o => <StatusPill {...STATUS[o.status]} /> },
  { head: 'Amount', width: '90px', end: true, cell: o => <AmountCell>{rupees(o.amount)}</AmountCell> },
]

/** Row status ↔ details stepper index (Order placed · Packed · Dispatched · Delivered). */
const STEP_OF: Partial<Record<OnlineStatus, number>> = { Awaiting: 0, Packed: 1, 'On the way': 2, Delivered: 3 }
const STATUS_AT: OnlineStatus[] = ['Awaiting', 'Packed', 'On the way', 'Delivered']
const summary = (o: OnlineOrder) => ({ id: o.id, customer: o.customer, amount: rupees(o.amount), total: o.amount, pay: o.pay, step: STEP_OF[o.status] })

export default function OnlineOrders({ orders, setOrders, toolbar }: {
  orders: OnlineOrder[]; setOrders: (f: (list: OnlineOrder[]) => OnlineOrder[]) => void; toolbar: ReactNode
}) {
  const [filter, setFilter] = useState<Filter>('All')
  const [open, setOpen] = useState<OnlineOrderSummary | null>(null)
  const [assigning, setAssigning] = useState<OnlineOrderSummary[] | null>(null)
  const [cancelling, setCancelling] = useState<OnlineOrder[] | null>(null)

  const visible = useMemo(() => orders.filter(o => matches(o, filter)), [orders, filter])
  const { selected, toggle, toggleAll, clear } = useSelection(visible.map(o => o.id))
  const cursor = useRowKeys({ rows: visible, onOpen: o => setOpen(summary(o)), onToggle: toggle, onToggleAll: toggleAll, blocked: !!open || !!cancelling || !!assigning, selectedCount: selected.size })

  /** Selected orders that are still waiting / packed move to "On the Way". */
  const dispatch = (ids: Set<string>) =>
    setOrders(list => list.map(o => (ids.has(o.id) && dispatchable(o) ? { ...o, status: 'On the way' } : o)))

  const assign = () => setAssigning(orders.filter(o => selected.has(o.id)).map(summary))
  const sheet = () => { exportOnline(orders.filter(o => selected.has(o.id))); clear() }
  const markDispatched = () => { dispatch(selected); clear() }
  /** Delivered or already cancelled orders can't be cancelled, so only the rest go to the pop-up. */
  const startCancel = () => setCancelling(orders.filter(o => selected.has(o.id) && o.status !== 'Delivered' && o.status !== 'Cancelled'))
  const cancelOrders = (list: OnlineOrder[]) => {
    const ids = new Set(list.map(o => o.id))
    setOrders(all => all.map(o => (ids.has(o.id) ? { ...o, status: 'Cancelled' } : o)))
    setCancelling(null)
    clear()
  }
  const closeAssign = () => { setAssigning(null); clear() }

  const bar = selected.size > 0
    ? <BulkBar count={selected.size} noun="order" onClear={clear} actions={[
        { label: 'Assign delivery partner', icon: ICON.userCheck, onClick: assign, k: 'P' },
        { label: 'Mark as dispatched', icon: ICON.truck, onClick: markDispatched, k: 'D' },
        { label: 'Download Excel sheet', icon: ICON.download, onClick: sheet, k: 'E' },
        { label: 'Cancel orders', icon: ICON.cancelCircle, danger: true, onClick: startCancel, k: 'C' },
      ]} />
    : <FiltersRow options={FILTERS} value={filter} onChange={setFilter} />

  return (
    <>
      <OrdersPage toolbar={toolbar} bar={bar} selecting={selected.size > 0} footer={<TableFooter noun="orders" openLabel="Open details" />}>
        <OrdersTable rows={visible} cols={COLS} selected={selected} active={cursor} dim={o => o.status === 'Cancelled'}
          onToggle={toggle} onToggleAll={toggleAll} onOpen={o => setOpen(summary(o))} />
      </OrdersPage>
      {cancelling && (() => {
        const paid = cancelling.filter(o => o.pay !== 'COD').reduce((s, o) => s + o.amount, 0)
        const skipped = selected.size - cancelling.length
        const n = cancelling.length
        return (
          <CancelPopup reasons={ONLINE_CANCEL_REASONS} title={n ? `Cancel ${n} order${n === 1 ? '' : 's'}?` : 'Nothing to cancel'} keepLabel="Keep orders" total={paid}
            subtitle={skipped ? `${skipped} delivered or already cancelled order${skipped === 1 ? ' is' : 's are'} skipped` : `${n} order${n === 1 ? '' : 's'} selected`}
            note="Customers get a cancellation message and the items go back to stock. You can’t undo this."
            refundNote={paid ? `${rupees(paid)} paid online goes back to customers automatically via Razorpay. Cash on delivery orders have nothing to refund.` : 'All are cash on delivery, nothing was collected, so there is nothing to refund.'}
            confirmLabel={paid ? `Cancel & refund ${rupees(paid)}` : `Cancel ${n} order${n === 1 ? '' : 's'}`}
            onKeep={() => setCancelling(null)} onConfirm={() => (n ? cancelOrders(cancelling) : setCancelling(null))} />
        )
      })()}
      {(open || assigning) && (
        // portal so the overlay also dims the sidebar (z-10)
        <StagePortal>
          <Suspense fallback={null}>
            {open && <OnlineOrderDetails order={open} onClose={() => setOpen(null)}
              onStep={i => setOrders(list => list.map(o => (o.id === open.id ? { ...o, status: STATUS_AT[i] } : o)))}
              onCancel={() => { setOrders(list => list.map(o => (o.id === open.id ? { ...o, status: 'Cancelled' } : o))); setOpen(null) }} />}
            {assigning && <AssignPartnerFlow orders={assigning} onAssigned={() => dispatch(new Set(assigning.map(o => o.id)))} onClose={closeAssign} />}
          </Suspense>
        </StagePortal>
      )}
    </>
  )
}

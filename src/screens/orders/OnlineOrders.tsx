// 05 · Orders · Online (Figma 3157:28103) and 05c (3432:58250) rows selected → bulk bar
// (Assign delivery partner / Mark as dispatched).
// Row click → 05b OnlineOrderDetails; "Assign delivery partner" → 05d/05e AssignPartnerFlow (both owned by online/).
import { cancelBill } from '../newbill/saveBill'
import Avatar from '../../components/ui/Avatar'
import { exportOnline } from './sheet'
import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { StagePortal, useNav } from '../../nav'
import Button from '../../components/ui/Button'
import Toast, { type ToastNote } from '../../components/ui/Toast'
import EmptyState from '../../components/ui/EmptyState'
import { OnlineOrdersArt } from '../../components/ui/EmptyArt'
import { useBuyStatus } from '../home/data'
import { CancelPopup, ONLINE_CANCEL_REASONS } from './CancelPopup'
import {
  AmountCell, BulkBar, FiltersRow, IdCell, NoRows, OrdersPage, OrdersTable, StatusPill, orderKeys, TwoLine, WithLead, type Column,
} from './OrdersViews'
import TableFooter from '../../components/ui/TableFooter'
import { usePages } from '../../components/ui/usePages'
import { useSelection } from './useSelection'
import { useRowKeys } from './useRowKeys'
import { ordersOpen } from './openFilter'
import { ICON } from './assets'
import { rupees, type OnlineOrder, type OnlineStatus } from './data'
import { STATUS_AT, clock, partnerOf, usePartners, type Partner } from './online/data'

// Pop-ups owned by online/ — each brings its own Overlay + FrameBox.
const OnlineOrderDetails = lazy(() => import('./online/OnlineOrderDetails'))
const AssignPartnerFlow = lazy(() => import('./online/AssignPartnerFlow'))

const PILL = 'px-[8px] py-[4px]'
const STATUS: Record<OnlineStatus, { label: string; icon: string; tone: string }> = {
  Awaiting: { label: 'Awaiting Confirmation', icon: ICON.awaiting, tone: `${PILL} bg-warning-530/8 text-warning-500` },
  Packed: { label: 'Packed', icon: ICON.packed, tone: `${PILL} bg-brand/10 text-brand` },
  'On the way': { label: 'On the Way', icon: ICON.onTheWay, tone: `${PILL} bg-brand/10 text-brand` },
  Delivered: { label: 'Delivered', icon: ICON.delivered, tone: `${PILL} bg-success-420/10 text-success-420` },
  Cancelled: { label: 'Cancelled', icon: ICON.cancelCircle, tone: `${PILL} bg-danger-650/10 text-danger-650` },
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

function DeliveryCell({ type }: { type: string }) {
  return (
    <div className="flex gap-[4px] items-center">
      <img alt="" className="block size-[14px]" src={ICON.delivery} />
      <p className="font-medium leading-[1.1] text-label text-body-small tracking-[-0.12px] whitespace-nowrap">{type}</p>
    </div>
  )
}

/** Figma cells: Order 140 · Customer fill · Items 150 · Delivery 150 · Payment 120 · Status 160 · Amount 90. */
const COLS: Column<OnlineOrder>[] = [
  { head: 'Order', width: '140px', cell: o => <IdCell id={o.id} time={o.time} /> },
  { head: 'Customer', width: 'minmax(0,1fr)', cell: o => <WithLead lead={<Avatar name={o.customer} />}><TwoLine main={o.customer} sub={o.address} /></WithLead> },
  { skip: 'tablet', head: 'Items', width: '150px', cell: o => <TwoLine main={`${o.items} ${o.items === 1 ? 'item' : 'items'}`} sub={o.itemsDetail} /> },
  { skip: 'tall', head: 'Delivery', width: '150px', cell: o => <DeliveryCell type={o.delivery} /> },
  { head: 'Payment', width: '120px', cell: o => <TwoLine main={o.pay === 'Paid' ? 'Paid' : 'Cash on delivery'} sub={o.pay === 'Paid' ? 'Razorpay · UPI' : null} /> },
  { head: 'Status', width: '160px', cell: o => <StatusPill {...STATUS[o.status]} /> },
  { head: 'Amount', width: '90px', end: true, cell: o => <AmountCell>{rupees(o.amount)}</AmountCell> },
]

export default function OnlineOrders({ orders, found, query, setOrders, toolbar }: {
  orders: OnlineOrder[]; /** those the search leaves */ found: OnlineOrder[]; query: string; setOrders: (f: (list: OnlineOrder[]) => OnlineOrder[]) => void; toolbar: ReactNode
}) {
  const { go } = useNav(), buy = useBuyStatus()
  const [filter, setFilter] = useState<Filter>(() => ordersOpen.peek() ?? 'All')
  useEffect(() => ordersOpen.clear(), [])
  const [open, setOpen] = useState<OnlineOrder | null>(null)
  const [assigning, setAssigning] = useState<OnlineOrder[] | null>(null)
  const [cancelling, setCancelling] = useState<OnlineOrder[] | null>(null)

  const visible = useMemo(() => found.filter(o => matches(o, filter)), [found, filter])
  const { shown, scroller, paging } = usePages(visible, `${filter}|${query}`)
  const { selected, toggle, toggleAll, togglePage, clear } = useSelection(visible.map(o => o.id), shown.map(o => o.id))
  const cursor = useRowKeys({ rows: shown, paging, onOpen: setOpen, onToggle: toggle, onToggleAll: toggleAll, blocked: !!open || !!cancelling || !!assigning, selectedCount: selected.size })

  /** Selected orders that are still waiting / packed move to "On the Way". */
  const partners = usePartners()
  const dispatch = (ids: Set<string>, to?: Partner) => {
    const at = clock()
    setOrders(list => list.map(o => (ids.has(o.id) && dispatchable(o)
      ? { ...o, status: 'On the way', stepAt: at, partner: to ? { name: to.name, phone: to.phone, at } : partnerOf(o, partners) } : o)))
  }

  const [toast, setToast] = useState<ToastNote | null>(null)
  /** the ticked orders that can still go out; when none can, it says why */
  const toSend = () => {
    const list = orders.filter(o => selected.has(o.id) && dispatchable(o))
    if (!list.length) setToast({ title: 'Nothing to dispatch', detail: 'These orders are already on the way, delivered or cancelled' })
    return list
  }
  const assign = () => { const list = toSend(); if (list.length) setAssigning(list) }
  const sheet = () => { exportOnline(orders.filter(o => selected.has(o.id))); clear() }
  const markDispatched = () => {
    const n = toSend().length, rest = selected.size - n
    if (!n) return
    dispatch(selected)
    clear()
    setToast({ title: n === 1 ? '1 order is on the way' : `${n} orders are on the way`, detail: rest ? `${rest} already sent or cancelled, not changed` : 'Marked as dispatched' })
  }
  /** Delivered or already cancelled orders can't be cancelled, so only the rest go to the pop-up. */
  const startCancel = () => setCancelling(orders.filter(o => selected.has(o.id) && o.status !== 'Delivered' && o.status !== 'Cancelled'))
  const cancelOrders = (list: OnlineOrder[]) => {
    const ids = new Set(list.map(o => o.id))
    ids.forEach(cancelBill)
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
      <OrdersPage scroller={scroller} toolbar={toolbar} bar={orders.length > 0 && bar} selecting={selected.size > 0} footer={orders.length > 0 && <TableFooter noun="orders" paging={paging} total={orders.length} keys={orderKeys('Open details')} />}>
        {!orders.length ? (buy === 'none' ? (
          <EmptyState art={<OnlineOrdersArt />} title="Get orders while you are busy" text="Open your free store on BUY. Customers order from home and their orders come straight here.">
            <Button size="md" onClick={() => go('buystore')}>Set up BUY Store</Button>
          </EmptyState>
        ) : (
          <EmptyState art={<OnlineOrdersArt />} title="Your first online order is on its way" text="Share your store link with your customers on WhatsApp. Their orders come straight here.">
            <Button size="md" onClick={() => go('buystore')}>Share my store</Button>
          </EmptyState>
        )) : <OrdersTable rows={shown} cols={COLS} selected={selected} active={cursor} dim={o => o.status === 'Cancelled'}
          onToggle={toggle} onToggleAll={togglePage} onOpen={setOpen} />}
        {orders.length > 0 && !visible.length && <NoRows>{query.trim() ? `No match for “${query.trim()}”` : 'No orders match'}</NoRows>}
      </OrdersPage>
      {toast && <Toast key={toast.title} {...toast} onClose={() => setToast(null)} />}
      {cancelling && (() => {
        const paid = cancelling.filter(o => o.pay !== 'COD').reduce((s, o) => s + o.amount, 0)
        const skipped = selected.size - cancelling.length
        const n = cancelling.length
        return (
          <CancelPopup reasons={ONLINE_CANCEL_REASONS} title={n ? `Cancel ${n} order${n === 1 ? '' : 's'}?` : 'Nothing to cancel'} keepLabel="Keep orders" total={paid}
            subtitle={skipped ? `${skipped} delivered or already cancelled order${skipped === 1 ? ' is' : 's are'} skipped` : `${n} order${n === 1 ? '' : 's'} selected`}
            note="Customers get a cancellation message and the items go back to stock. You can’t undo this."
            refundNote={paid ? `${rupees(paid)} paid online goes back to customers automatically via Razorpay. Cash on delivery orders have nothing to refund.` : 'All are cash on delivery, so there is nothing to refund.'}
            confirmLabel={paid ? `Cancel & refund ${rupees(paid)}` : `Cancel ${n} order${n === 1 ? '' : 's'}`}
            onKeep={() => setCancelling(null)} onConfirm={() => (n ? cancelOrders(cancelling) : setCancelling(null))} />
        )
      })()}
      {(open || assigning) && (
        // portal so the overlay also dims the sidebar (z-10)
        <StagePortal>
          <Suspense fallback={null}>
            {open && <OnlineOrderDetails order={open} onClose={() => setOpen(null)}
              onStep={(i, partner, stepAt) => setOrders(list => list.map(o => (o.id === open.id ? { ...o, status: STATUS_AT[i], partner, stepAt } : o)))}
              onCancel={() => { cancelOrders([open]); setOpen(null) }} />}
            {assigning && <AssignPartnerFlow orders={assigning} onAssigned={p => dispatch(new Set(assigning.map(o => o.id)), p)} onClose={closeAssign} />}
          </Suspense>
        </StagePortal>
      )}
    </>
  )
}

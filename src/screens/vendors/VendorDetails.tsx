// 24d / 24e / 24i · Vendor details page beside Sidebar (Figma 5753:147191, 5753:148158, 5753:153023).
import SortMenu from '../../components/ui/SortMenu'
import { Fragment, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import TopBar from '../../components/TopBar'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import Kbd from '../../components/ui/Kbd'
import TabSwitcher from '../../components/ui/TabSwitcher'
import Toast from '../../components/ui/Toast'
import { StagePortal } from '../../nav'
import { VIMG, formatUnit, inr, type PurchaseOrder, type Vendor, type VendorProduct } from './data'
import { createPurchaseOrder, receivePurchaseOrder, setVendorProducts, updateVendor } from './vendorsState'
import { openWhatsapp } from '../../components/whatsapp'

const AddVendorModal = lazy(() => import('./AddVendorModal'))
const VendorProductsPicker = lazy(() => import('./VendorProductsPicker'))
const CreatePurchaseOrderModal = lazy(() => import('./CreatePurchaseOrderModal'))
const PurchaseOrderCreatedModal = lazy(() => import('./PurchaseOrderCreatedModal'))
const StockReceivedModal = lazy(() => import('./StockReceivedModal'))

type ProductSort = 'low' | 'name' | 'price'
const PRODUCT_SORT_LABELS: Record<ProductSort, string> = {
  low: 'Sorted by low stock first',
  name: 'Sorted by name',
  price: 'Sorted by highest price',
}

type ActionToast = {
  title: string
  detail?: string
  viewPo?: PurchaseOrder
}

function StatusBadge({ label, tone }: { label: string; tone: 'error' | 'success' | 'warning' }) {
  const cls =
    tone === 'error'
      ? 'bg-danger-50 text-danger-600'
      : tone === 'warning'
        ? 'bg-warning-subtle text-warning'
        : 'bg-success-subtle text-success-700'
  return (
    <span className={`inline-flex h-[24px] items-center px-[8px] rounded-[999px] text-body-small font-medium leading-[13.2px] whitespace-nowrap shrink-0 ${cls}`}>
      {label}
    </span>
  )
}

/** "₹85 / pc · not bought yet", or the last purchase after a new price typed in since */
function boughtNote(p: VendorProduct) {
  const price = `₹${p.price.toLocaleString('en-IN')} / ${p.unit}`
  if (p.linked) return p.price && !p.hasVariants ? `${price} · not bought yet` : p.lastBoughtNote
  return p.ownPrice ? `Now ${price} · ${p.lastBoughtNote}` : p.lastBoughtNote
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-[4px] w-full">
      <p className="font-normal text-tertiary text-body-small leading-[13.2px]">{label}</p>
      <p className="font-normal text-ink text-body-medium leading-[1.2] tracking-[-0.42px]">{value}</p>
    </div>
  )
}

export default function VendorDetails({
  vendor: v,
  onClose,
}: {
  vendor: Vendor
  onClose: () => void
  onToast?: (title: string, detail?: string) => void
}) {
  const [tab, setTab] = useState<'products' | 'orders'>('products')
  const [sort, setSort] = useState<ProductSort>('low')
  const [showAllProducts, setShowAllProducts] = useState(false)
  const [copied, setCopied] = useState(false)

  const [editOpen, setEditOpen] = useState(false)
  const [createPoOpen, setCreatePoOpen] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const [poModal, setPoModal] = useState<{ po: PurchaseOrder; mode: 'created' | 'view' } | null>(null)
  const [receivePo, setReceivePo] = useState<PurchaseOrder | null>(null)
  const [localToast, setLocalToast] = useState<ActionToast | null>(null)

  const lowToOrder = v.products.filter(p => p.stock <= p.lowThreshold && !p.hasVariants).length
  const pendingPo = v.purchaseOrders.find(po => po.status === 'pending') ?? null

  const sortedProducts = useMemo(() => {
    const list = [...v.products]
    if (sort === 'low') {
      list.sort((a, b) => {
        const aLow = a.stock <= a.lowThreshold ? 0 : 1
        const bLow = b.stock <= b.lowThreshold ? 0 : 1
        if (aLow !== bLow) return aLow - bLow
        return a.stock - b.stock
      })
    } else if (sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name))
    } else {
      list.sort((a, b) => b.price - a.price)
    }
    return list
  }, [v.products, sort])

  const displayedProducts = showAllProducts ? sortedProducts : sortedProducts.slice(0, 4)

  const copyPhone = () => {
    navigator.clipboard?.writeText(v.phone).catch(() => {})
    setCopied(true)
    setLocalToast({ title: 'Number copied', detail: v.phone })
    setTimeout(() => setCopied(false), 1500)
  }

  const keyRef = useRef({
    editOpen,
    createPoOpen,
    poModal,
    receivePo,
    choosing,
    pendingPo,
    onClose,
    openChoose: () => setChoosing(true),
    openCreate: () => setCreatePoOpen(true),
    openEdit: () => setEditOpen(true),
    openWhatsapp: () => openWhatsapp(v.phone),
    openViewPo: () => {
      if (pendingPo) setPoModal({ po: pendingPo, mode: 'view' })
    },
    openReceive: () => {
      if (pendingPo) setReceivePo(pendingPo)
    },
  })
  keyRef.current = {
    editOpen,
    createPoOpen,
    poModal,
    receivePo,
    choosing,
    pendingPo,
    onClose,
    openChoose: () => setChoosing(true),
    openCreate: () => setCreatePoOpen(true),
    openEdit: () => setEditOpen(true),
    openWhatsapp: () => openWhatsapp(v.phone),
    openViewPo: () => {
      if (pendingPo) setPoModal({ po: pendingPo, mode: 'view' })
    },
    openReceive: () => {
      if (pendingPo) setReceivePo(pendingPo)
    },
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return // a pop-up above used it
      const k = keyRef.current
      if (e.key === 'Escape' && !document.querySelector('[aria-modal], [data-overlay]')) {
        e.preventDefault()
        k.onClose()
        return
      }
      if (k.editOpen || k.createPoOpen || k.poModal || k.receivePo || k.choosing) return
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const el = e.target as HTMLElement | null
      if (el?.closest('input, textarea, select') || document.querySelector('[aria-modal], [data-overlay]')) return

      if (e.code === 'KeyE') { e.preventDefault(); k.openEdit() }
      else if (e.code === 'KeyW') { e.preventDefault(); k.openWhatsapp() }
      else if (e.code === 'KeyP') { e.preventDefault(); k.openCreate() }
      else if (e.code === 'KeyA') { e.preventDefault(); k.openChoose() }
      else if (e.code === 'KeyV' && k.pendingPo) { e.preventDefault(); k.openViewPo() }
      else if (e.code === 'KeyR' && k.pendingPo) { e.preventDefault(); k.openReceive() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const subtitle = `${v.productsCount} ${v.productsCount === 1 ? 'product' : 'products'} · ${
    v.lowStockCount > 0 ? `${v.lowStockCount} low stock` : 'all in stock'
  } · vendor since ${v.since}`

  return (
    <main className="absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[16px] pb-[24px] overflow-y-auto no-scrollbar">
      <TopBar title={v.name} subtitle={subtitle} onBack={onClose} />

      {/* Vendor contact strip */}
      <div className="border border-subtle bg-surface rounded-[16px] px-[16px] py-[8px] flex gap-[16px] items-center shrink-0 w-full">
        <div className="flex gap-[8px] items-center shrink-0">
          <p className="text-body-medium text-ink tracking-[-0.42px] whitespace-nowrap">{v.phone}</p>
          <button
            type="button"
            onClick={copyPhone}
            title={`Copy ${v.phone}`}
            aria-label={`Copy ${v.phone}`}
            className="press bg-primary-120 hover:bg-primary-170 transition-colors flex items-center justify-center rounded-[999px] size-[32px] shrink-0 cursor-pointer"
          >
            <img alt="" className="block size-[14.5px]" src={copied ? VIMG.tick : VIMG.copy} />
          </button>
        </div>

        <div className="flex flex-1 gap-[8px] items-center min-w-0">
          <img alt="" className="block size-[16px] shrink-0" src={VIMG.location} />
          <p className="truncate text-neutral-440 text-body-medium tracking-[-0.42px]">
            {[v.area, v.city].filter(Boolean).join(', ')} · Vendor since {v.since}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="press flex gap-[8px] items-center shrink-0 cursor-pointer hover:underline"
        >
          <img alt="" className="block size-[16px]" src={VIMG.edit} />
          <span className="font-medium text-brand text-body-medium whitespace-nowrap">Edit vendor</span>
          <Kbd>E</Kbd>
        </button>
      </div>

      {/* 24e · Card · Order pending (shown when an open PO exists) */}
      {pendingPo && (
        <div className="bg-surface border border-default rounded-[16px] flex gap-[16px] items-center p-[16px] shrink-0 w-full fade-in">
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <p className="font-medium text-tertiary text-body-small">
              Order pending · waiting for delivery
            </p>
            <div className="flex gap-[8px] items-center flex-wrap">
              <p className="font-semibold text-heading-h1 text-ink leading-[normal]">
                {pendingPo.id} · {inr(pendingPo.amount)}
              </p>
              <StatusBadge label={pendingPo.dueBadge} tone="warning" />
            </div>
            <p className="font-normal text-tertiary text-body-small">
              Ordered {pendingPo.shortDate} · {pendingPo.items.length} {pendingPo.items.length === 1 ? 'item' : 'items'} ·{' '}
              {pendingPo.paid ? 'paid upfront' : 'not paid, pay on delivery'}
            </p>
          </div>
          <div className="flex gap-[8px] items-center shrink-0">
            <Button
              size="md"
              variant="secondary"
              keys="V"
              onClick={() => setPoModal({ po: pendingPo, mode: 'view' })}
            >
              View PO
            </Button>
            <Button
              size="md"
              keys="R"
              onClick={() => setReceivePo(pendingPo)}
            >
              Stock received
            </Button>
          </div>
        </div>
      )}

      {/* Card · Purchases */}
      <div className="bg-surface border border-default rounded-[16px] flex gap-[16px] items-center p-[16px] shrink-0 w-full">
        <div className="flex flex-1 flex-col gap-[4px] min-w-0">
          <p className="font-medium text-tertiary text-body-small">Stock bought · last 30 days</p>
          <p className="font-semibold text-heading-h1 text-ink leading-[normal]">{v.bought30Days ? inr(v.bought30Days) : 'Nothing bought yet'}</p>
          <p className="font-normal text-tertiary text-body-small">
            {v.timesBought30Days ? <>Bought {v.timesBought30Days} {v.timesBought30Days === 1 ? 'time' : 'times'} · last purchase {v.lastPurchaseSummary}</> : 'Your purchases from this vendor show here'}
          </p>
        </div>

        <div className="flex gap-[8px] items-center shrink-0">
          <Button
            size="md"
            variant="secondary"
            icon={VIMG.whatsapp}
            keys="W"
            onClick={() => openWhatsapp(v.phone)}
          >
            WhatsApp
          </Button>
          <Button
            size="md"
            icon={VIMG.addWhite}
            keys="P"
            onClick={() => setCreatePoOpen(true)}
          >
            {lowToOrder > 0 ? `Reorder low stock (${lowToOrder})` : 'New purchase order'}
          </Button>
        </div>
      </div>

      {/* Main 2-col area */}
      <div className="flex gap-[24px] items-start w-full shrink-0">
        <div className="flex flex-1 flex-col gap-[16px] min-w-0">
          <TabSwitcher
            tabs={['products', 'orders'] as const}
            value={tab}
            onChange={setTab}
            className="w-[340px]"
            label={t =>
              t === 'products'
                ? `Products (${v.productsCount})`
                : `Purchase orders (${v.purchaseOrders.length})`
            }
          />

          {tab === 'products' ? (
            <div className="bg-surface border border-default rounded-[16px] p-[16px] flex flex-col w-full">
              <div className="flex gap-[8px] items-center w-full relative">
                <p className="flex-1 font-medium text-primary text-body-large leading-[19.2px]">
                  Products from this vendor
                </p>
                <Button size="md" variant="secondary" keys="A" onClick={() => setChoosing(true)}>Add products</Button>
                {v.products.length > 1 && <SortMenu pill value={sort} names={PRODUCT_SORT_LABELS} onChange={setSort} />}
              </div>

              {displayedProducts.length === 0 ? (
                <p className="py-[24px] text-center text-body-small-plus text-placeholder">
                  No products linked to {v.name} yet.
                </p>
              ) : (
                displayedProducts.map((p, idx) => {
                  const isLow = p.stock <= p.lowThreshold
                  const onOrderQty = pendingPo?.items.find(i => i.productId === p.id)?.orderedQty
                  const stockUnit = formatUnit(p.stock, p.unit, p.unitPlural)
                  const badgeLabel = isLow
                    ? onOrderQty
                      ? `Low · ${p.stock} ${stockUnit} · ${onOrderQty}${p.unit === 'kg' ? ' kg' : ''} on order`
                      : `Low · ${p.stock} ${stockUnit}`
                    : `In stock · ${p.stock} ${stockUnit}`
                  return (
                    <Fragment key={p.id}>
                      {idx > 0 && <DottedLine />}
                      <div className="flex gap-[16px] items-center py-[16px] w-full">
                        <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                          <p className="truncate font-normal text-body-medium text-ink tracking-[-0.42px]">
                            {p.name}
                          </p>
                          <p className="font-normal text-tertiary text-body-small leading-[13.2px]">
                            {boughtNote(p)}
                          </p>
                        </div>
                        <StatusBadge label={badgeLabel} tone={isLow ? 'error' : 'success'} />
                      </div>
                    </Fragment>
                  )
                })
              )}

              {sortedProducts.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllProducts(s => !s)}
                  className="self-start text-brand text-body-small font-normal hover:underline cursor-pointer pt-[4px]"
                >
                  {showAllProducts ? 'Show fewer products' : `See all ${v.productsCount} products`}
                </button>
              )}
            </div>
          ) : (
            <div className="bg-surface border border-default rounded-[16px] p-[16px] flex flex-col w-full">
              <div className="flex items-center justify-between w-full mb-[4px]">
                <p className="font-medium text-primary text-body-large leading-[19.2px]">
                  Purchase orders
                </p>
                <p className="text-body-small text-tertiary">
                  {v.purchaseOrders.length} total
                </p>
              </div>
              {v.purchaseOrders.length === 0 ? (
                <p className="py-[28px] text-center text-body-small-plus text-placeholder">
                  No purchase orders yet for {v.name}.
                </p>
              ) : (
                v.purchaseOrders.map((po, idx) => (
                  <Fragment key={po.id}>
                    {idx > 0 && <DottedLine />}
                    <div className="flex gap-[16px] items-center py-[16px] w-full">
                      <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                        <div className="flex items-center gap-[8px]">
                          <p className="font-medium text-body-medium text-ink">
                            {po.id} · {inr(po.amount)}
                          </p>
                          <StatusBadge
                            label={po.status === 'pending' ? po.dueBadge : po.dueBadge}
                            tone={po.status === 'pending' ? 'warning' : 'success'}
                          />
                        </div>
                        <p className="text-tertiary text-body-small truncate">
                          {po.items.map(i => `${i.name.split(' - ')[0]} (${i.orderedQty} ${formatUnit(i.orderedQty, i.unit, i.unitPlural)})`).join(' · ')}
                        </p>
                      </div>
                      <div className="flex gap-[8px] shrink-0">
                        <button
                          type="button"
                          onClick={() => setPoModal({ po, mode: 'view' })}
                          className="press border border-strong hover:border-brand/40 rounded-[20px] px-[12px] py-[6px] text-body-small font-medium text-brand cursor-pointer"
                        >
                          View PO
                        </button>
                        {po.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => setReceivePo(po)}
                            className="press bg-brand hover:bg-primary-750 rounded-[20px] px-[12px] py-[6px] text-body-small font-medium text-inverse cursor-pointer"
                          >
                            Receive stock
                          </button>
                        )}
                      </div>
                    </div>
                  </Fragment>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right Summary card (w-320) */}
        <div className="bg-surface border border-default rounded-[16px] flex flex-col gap-[16px] p-[16px] shrink-0 w-[320px]">
          <p className="font-medium text-primary text-body-large leading-[19.2px]">Summary</p>
          {v.productsCount > 0 && <><SummaryStat
            label="Products"
            value={`${v.productsCount} · ${v.lowStockCount > 0 ? `${v.lowStockCount} low stock` : 'all in stock'}`}
          />
          <DottedLine /></>}
          {v.timesBought30Days > 0 && <><SummaryStat label="Stock bought · 30 days" value={inr(v.bought30Days)} />
          <DottedLine />
          <SummaryStat label="Times bought · 30 days" value={String(v.timesBought30Days)} />
          <DottedLine /></>}
          <SummaryStat label="Last purchase" value={v.lastPurchaseSummary} />
          <DottedLine />
          <SummaryStat
            label="Open purchase orders"
            value={pendingPo ? `1 · ${pendingPo.id}` : 'None'}
          />
          <DottedLine />
          <SummaryStat label="GSTIN" value={v.gstin || 'Not added'} />
        </div>
      </div>

      {editOpen && (
        <StagePortal>
          <Suspense fallback={null}>
            <AddVendorModal
              initial={v}
              onClose={() => setEditOpen(false)}
              onSave={input => {
                updateVendor(v.id, input)
                setEditOpen(false)
                setLocalToast({ title: 'Vendor updated', detail: input.name })
              }}
            />
          </Suspense>
        </StagePortal>
      )}

      {choosing && (
        <Suspense fallback={null}>
          <VendorProductsPicker
            value={v.products}
            onClose={() => setChoosing(false)}
            onSave={list => {
              setVendorProducts(v.id, list)
              setChoosing(false)
              setTab('products')
              setLocalToast({ title: 'Vendor updated', detail: v.name })
            }}
          />
        </Suspense>
      )}

      {createPoOpen && (
        <StagePortal>
          <Suspense fallback={null}>
            <CreatePurchaseOrderModal
              vendor={v}
              onClose={() => setCreatePoOpen(false)}
              onCreate={payload => {
                const created = createPurchaseOrder(payload)
                setCreatePoOpen(false)
                if (created) setPoModal({ po: created, mode: 'created' })
              }}
            />
          </Suspense>
        </StagePortal>
      )}

      {poModal && (
        <StagePortal>
          <Suspense fallback={null}>
            <PurchaseOrderCreatedModal
              po={poModal.po}
              mode={poModal.mode}
              onClose={() => setPoModal(null)}
              onPrint={() => {
                setLocalToast({ title: `${poModal.po.id} sent to printer` })
                setPoModal(null)
              }}
              onShare={() => {
                setLocalToast({ title: `${poModal.po.id} shared on WhatsApp`, detail: v.name })
                setPoModal(null)
              }}
            />
          </Suspense>
        </StagePortal>
      )}

      {receivePo && (
        <StagePortal>
          <Suspense fallback={null}>
            <StockReceivedModal
              po={receivePo}
              onClose={() => setReceivePo(null)}
              onConfirm={params => {
                const res = receivePurchaseOrder({
                  vendorId: v.id,
                  poId: receivePo.id,
                  receivedQtys: params.receivedQtys,
                  billAmount: params.billAmount,
                  paidNow: params.paidNow,
                })
                setReceivePo(null)
                if (res) {
                  setLocalToast({
                    title: `Stock added to ${res.updatedCount} ${res.updatedCount === 1 ? 'product' : 'products'}`,
                    detail: res.addedSummary,
                    viewPo: res.po,
                  })
                }
              }}
            />
          </Suspense>
        </StagePortal>
      )}

      {localToast && (
        <Toast
          key={localToast.title + (localToast.detail ?? '')}
          title={localToast.title}
          detail={localToast.detail}
          onClose={() => setLocalToast(null)}
          action={
            localToast.viewPo ? (
              <button
                type="button"
                onClick={() => {
                  const po = localToast.viewPo!
                  setLocalToast(null)
                  setPoModal({ po, mode: 'view' })
                }}
                className="font-semibold text-body-medium text-brand hover:underline whitespace-nowrap cursor-pointer"
              >
                View PO
              </button>
            ) : undefined
          }
        />
      )}
    </main>
  )
}

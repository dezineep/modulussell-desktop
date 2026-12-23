// 24d / 24e / 24i · Vendor details page beside Sidebar (Figma 5753:147191, 5753:148158, 5753:153023).
import { Fragment, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import TopBar from '../../components/TopBar'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import Kbd from '../../components/ui/Kbd'
import TabSwitcher from '../../components/ui/TabSwitcher'
import Toast from '../../components/ui/Toast'
import { StagePortal } from '../../nav'
import { VIMG, formatUnit, inr, type PurchaseOrder, type Vendor } from './data'
import { createPurchaseOrder, receivePurchaseOrder, updateVendor } from './vendorsState'
import { openWhatsapp } from '../../components/whatsapp'

const AddVendorModal = lazy(() => import('./AddVendorModal'))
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
      ? 'bg-[#fee6e6] text-[#e00004]'
      : tone === 'warning'
        ? 'bg-[#fff7e8] text-[#9a6200]'
        : 'bg-[#e6f7e7] text-[#00800a]'
  return (
    <span className={`inline-flex h-[24px] items-center px-[8px] rounded-[999px] text-[12px] font-medium leading-[13.2px] whitespace-nowrap shrink-0 ${cls}`}>
      {label}
    </span>
  )
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-[4px] w-full">
      <p className="font-normal text-[#767676] text-[12px] leading-[13.2px]">{label}</p>
      <p className="font-normal text-black text-[14px] leading-[1.2] tracking-[-0.42px]">{value}</p>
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
  const [sortOpen, setSortOpen] = useState(false)
  const [showAllProducts, setShowAllProducts] = useState(false)
  const [copied, setCopied] = useState(false)

  const [editOpen, setEditOpen] = useState(false)
  const [createPoOpen, setCreatePoOpen] = useState(false)
  const [poModal, setPoModal] = useState<{ po: PurchaseOrder; mode: 'created' | 'view' } | null>(null)
  const [receivePo, setReceivePo] = useState<PurchaseOrder | null>(null)
  const [localToast, setLocalToast] = useState<ActionToast | null>(null)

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
    pendingPo,
    onClose,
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
    pendingPo,
    onClose,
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
      const k = keyRef.current
      if (e.key === 'Escape' && !document.querySelector('[aria-modal], [data-overlay]')) {
        e.preventDefault()
        k.onClose()
        return
      }
      if (k.editOpen || k.createPoOpen || k.poModal || k.receivePo) return
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const el = e.target as HTMLElement | null
      if (el?.closest('input, textarea, select') || document.querySelector('[aria-modal], [data-overlay]')) return

      if (e.code === 'KeyE') { e.preventDefault(); k.openEdit() }
      else if (e.code === 'KeyW') { e.preventDefault(); k.openWhatsapp() }
      else if (e.code === 'KeyP') { e.preventDefault(); k.openCreate() }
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
      <div className="border border-[#ededed] bg-white rounded-[16px] px-[16px] py-[8px] flex gap-[16px] items-center shrink-0 w-full">
        <div className="flex gap-[8px] items-center shrink-0">
          <p className="text-[14px] text-black tracking-[-0.42px] whitespace-nowrap">{v.phone}</p>
          <button
            type="button"
            onClick={copyPhone}
            title={`Copy ${v.phone}`}
            aria-label={`Copy ${v.phone}`}
            className="press bg-[#e8e5f7] hover:bg-[#dcd7f3] transition-colors flex items-center justify-center rounded-[999px] size-[32px] shrink-0 cursor-pointer"
          >
            <img alt="" className="block size-[14.5px]" src={copied ? VIMG.tick : VIMG.copy} />
          </button>
        </div>

        <div className="flex flex-1 gap-[8px] items-center min-w-0">
          <img alt="" className="block size-[16px] shrink-0" src={VIMG.location} />
          <p className="truncate text-[#a0a0a0] text-[14px] tracking-[-0.42px]">
            {[v.area, v.city].filter(Boolean).join(', ')} · Vendor since {v.since}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="press flex gap-[8px] items-center shrink-0 cursor-pointer hover:underline"
        >
          <img alt="" className="block size-[16px]" src={VIMG.edit} />
          <span className="font-medium text-[#261f8e] text-[14px] whitespace-nowrap">Edit vendor</span>
          <Kbd>E</Kbd>
        </button>
      </div>

      {/* 24e · Card · Order pending (shown when an open PO exists) */}
      {pendingPo && (
        <div className="bg-white border border-[#e4e4e4] rounded-[16px] flex gap-[16px] items-center p-[16px] shrink-0 w-full fade-in">
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <p className="font-medium text-[#737373] text-[12px]">
              Order pending · waiting for delivery
            </p>
            <div className="flex gap-[8px] items-center flex-wrap">
              <p className="font-semibold text-[24px] text-black leading-[normal]">
                {pendingPo.id} · {inr(pendingPo.amount)}
              </p>
              <StatusBadge label={pendingPo.dueBadge} tone="warning" />
            </div>
            <p className="font-normal text-[#737373] text-[12px]">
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
      <div className="bg-white border border-[#e4e4e4] rounded-[16px] flex gap-[16px] items-center p-[16px] shrink-0 w-full">
        <div className="flex flex-1 flex-col gap-[4px] min-w-0">
          <p className="font-medium text-[#737373] text-[12px]">Stock bought · last 30 days</p>
          <p className="font-semibold text-[24px] text-black leading-[normal]">{inr(v.bought30Days)}</p>
          <p className="font-normal text-[#737373] text-[12px]">
            Bought {v.timesBought30Days} {v.timesBought30Days === 1 ? 'time' : 'times'} · last purchase {v.lastPurchaseSummary}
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
            {v.lowStockCount > 0 ? `Reorder low stock (${v.lowStockCount})` : 'New purchase order'}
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
            <div className="bg-white border border-[#e4e4e4] rounded-[16px] p-[16px] flex flex-col w-full">
              <div className="flex gap-[10px] items-center w-full relative">
                <p className="flex-1 font-medium text-[#111] text-[16px] leading-[19.2px]">
                  Products from this vendor
                </p>
                <button
                  type="button"
                  onClick={() => setSortOpen(o => !o)}
                  className="bg-white border border-[#e4e4e4] hover:border-[#261f8e]/40 flex gap-[4px] items-center pl-[12px] pr-[8px] py-[5px] rounded-[999px] shrink-0 cursor-pointer"
                >
                  <span className="font-normal text-[#5f5f5f] text-[12px] leading-[13.2px] whitespace-nowrap">
                    {PRODUCT_SORT_LABELS[sort]}
                  </span>
                  <img alt="" className="block size-[14px]" src={VIMG.arrowDown} />
                </button>
                {sortOpen && (
                  <div className="absolute right-0 top-[calc(100%+6px)] z-20 bg-white border border-[#e4e4e4] rounded-[14px] py-[6px] min-w-[200px] shadow-[0_12px_32px_rgba(0,0,0,0.12)] pop-in">
                    {(['low', 'name', 'price'] as ProductSort[]).map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setSort(s)
                          setSortOpen(false)
                        }}
                        className={`w-full px-[14px] py-[8px] text-left text-[13px] cursor-pointer hover:bg-[#f4f4fa] ${
                          sort === s ? 'font-semibold text-[#261f8e]' : 'text-[#2b2b2b]'
                        }`}
                      >
                        {PRODUCT_SORT_LABELS[s]}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {displayedProducts.length === 0 ? (
                <p className="py-[28px] text-center text-[13px] text-[#8b8b8b]">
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
                          <p className="truncate font-normal text-[14px] text-black tracking-[-0.42px]">
                            {p.name}
                          </p>
                          <p className="font-normal text-[#767676] text-[12px] leading-[13.2px]">
                            {p.lastBoughtNote}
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
                  className="self-start text-[#261f8e] text-[12px] font-normal hover:underline cursor-pointer pt-[4px]"
                >
                  {showAllProducts ? 'Show fewer products' : `See all ${v.productsCount} products`}
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white border border-[#e4e4e4] rounded-[16px] p-[16px] flex flex-col w-full">
              <div className="flex items-center justify-between w-full mb-[4px]">
                <p className="font-medium text-[#111] text-[16px] leading-[19.2px]">
                  Purchase orders
                </p>
                <p className="text-[12px] text-[#767676]">
                  {v.purchaseOrders.length} total
                </p>
              </div>
              {v.purchaseOrders.length === 0 ? (
                <p className="py-[28px] text-center text-[13px] text-[#8b8b8b]">
                  No purchase orders yet for {v.name}.
                </p>
              ) : (
                v.purchaseOrders.map((po, idx) => (
                  <Fragment key={po.id}>
                    {idx > 0 && <DottedLine />}
                    <div className="flex gap-[16px] items-center py-[16px] w-full">
                      <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                        <div className="flex items-center gap-[8px]">
                          <p className="font-medium text-[14px] text-black">
                            {po.id} · {inr(po.amount)}
                          </p>
                          <StatusBadge
                            label={po.status === 'pending' ? po.dueBadge : po.dueBadge}
                            tone={po.status === 'pending' ? 'warning' : 'success'}
                          />
                        </div>
                        <p className="text-[#767676] text-[12px] truncate">
                          {po.items.map(i => `${i.name.split(' - ')[0]} (${i.orderedQty} ${formatUnit(i.orderedQty, i.unit, i.unitPlural)})`).join(' · ')}
                        </p>
                      </div>
                      <div className="flex gap-[8px] shrink-0">
                        <button
                          type="button"
                          onClick={() => setPoModal({ po, mode: 'view' })}
                          className="press border border-[#e4e4e4] hover:border-[#261f8e]/40 rounded-[20px] px-[12px] py-[6px] text-[12px] font-medium text-[#261f8e] cursor-pointer"
                        >
                          View PO
                        </button>
                        {po.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => setReceivePo(po)}
                            className="press bg-[#261f8e] hover:bg-[#1e1873] rounded-[20px] px-[12px] py-[6px] text-[12px] font-medium text-white cursor-pointer"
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
        <div className="bg-white border border-[#e4e4e4] rounded-[16px] flex flex-col gap-[16px] p-[16px] shrink-0 w-[320px]">
          <p className="font-medium text-[#111] text-[16px] leading-[19.2px]">Summary</p>
          <SummaryStat
            label="Products"
            value={`${v.productsCount} · ${v.lowStockCount > 0 ? `${v.lowStockCount} low stock` : 'all in stock'}`}
          />
          <DottedLine />
          <SummaryStat label="Stock bought · 30 days" value={inr(v.bought30Days)} />
          <DottedLine />
          <SummaryStat label="Times bought · 30 days" value={String(v.timesBought30Days)} />
          <DottedLine />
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
                className="font-semibold text-[14px] text-[#261f8e] hover:underline whitespace-nowrap cursor-pointer"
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

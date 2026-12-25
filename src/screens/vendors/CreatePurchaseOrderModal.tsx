// 24f · Create purchase order pop-up (Figma 5753:149777).
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import { TextField } from '../../components/ui/Field'
import { Keys } from '../../components/ui/Kbd'
import ModalShell from '../../components/ui/ModalShell'
import Toggle from '../../components/ui/Toggle'
import { macKeys } from '../../components/platform'
import { VIMG, formatUnit, inr, type PurchaseOrderItem, type Vendor } from './data'
import { dayFromNow } from '../../data/today'
import { products as shopProducts } from '../products/store'
import type { Extras } from '../newbill/checkout/extras'
import PoTotals from './PoTotals'
import { asVendorProduct, getNextPoId, type CreatePoPayload } from './vendorsState'

type DraftLine = PurchaseOrderItem & { qtyStr: string; priceStr: string }

const DELIVERY_PRESETS = [
  { id: 'tomorrow', label: `Tomorrow, ${dayFromNow(1)}`, dueShort: `due ${dayFromNow(1)}`, dueBadge: `Due tomorrow, ${dayFromNow(1)}` },
  { id: '2days', label: 'In 2 days', dueShort: `due ${dayFromNow(2)}`, dueBadge: 'Due in 2 days' },
] as const

export default function CreatePurchaseOrderModal({
  vendor,
  onClose,
  onCreate,
}: {
  vendor: Vendor
  onClose: () => void
  onCreate: (payload: CreatePoPayload) => void
}) {
  const nextPoId = useMemo(() => getNextPoId(), [])
  const mine = useMemo(() => vendor.products.filter(p => !p.hasVariants), [vendor.products])
  const lowProducts = mine.filter(p => p.stock <= p.lowThreshold)
  const initialSource = lowProducts.length > 0 ? lowProducts : mine.slice(0, 2)

  const [lines, setLines] = useState<DraftLine[]>(() =>
    initialSource.map(p => ({
      productId: p.id,
      name: p.name,
      orderedQty: p.reorderQty,
      qtyStr: String(p.reorderQty),
      stockLeftNote:
        p.stock <= p.lowThreshold
          ? `Low · ${p.stock} ${formatUnit(p.stock, p.unit, p.unitPlural)} left`
          : `In stock · ${p.stock} ${formatUnit(p.stock, p.unit, p.unitPlural)}`,
      unit: p.unit,
      unitPlural: p.unitPlural,
      price: p.price,
      priceStr: String(p.price),
    })),
  )

  const [pickerOpen, setPickerOpen] = useState(false)
  const [deliveryPreset, setDeliveryPreset] = useState<'tomorrow' | '2days' | 'custom'>('tomorrow')
  const [customDate, setCustomDate] = useState(() => dayFromNow(5))
  const [customOpen, setCustomOpen] = useState(false)
  const [note, setNote] = useState('')
  const [paid, setPaid] = useState(false)
  const [extras, setExtras] = useState<Extras>({})
  const [sheet, setSheet] = useState(false) // Add charge / Discount is open and has the keys
  const sheetRef = useRef(sheet)
  sheetRef.current = sheet

  // what this vendor sold before, then everything else the shop sells (a new vendor has no list yet)
  const shop = shopProducts.use()
  const availableToAdd = useMemo(() => {
    const names = new Set(vendor.products.map(p => p.name.toLowerCase()))
    return [...mine, ...shop.filter(p => !p.variants?.length && !names.has(p.name.toLowerCase()) && !vendor.products.some(v => v.id === p.id)).map(asVendorProduct)].filter(p => !lines.some(l => l.productId === p.id))
  }, [vendor.products, mine, shop, lines])

  const updateLine = (productId: string, patch: Partial<DraftLine>) => {
    setLines(prev =>
      prev.map(l => {
        if (l.productId !== productId) return l
        const next = { ...l, ...patch }
        next.orderedQty = Math.max(0, Number(next.qtyStr) || 0)
        next.price = Math.max(0, Number(next.priceStr) || 0)
        return next
      }),
    )
  }

  const removeLine = (productId: string) => {
    setLines(prev => prev.filter(l => l.productId !== productId))
  }

  const addProductLine = (p: Vendor['products'][number]) => {
    setLines(prev => [
      ...prev,
      {
        productId: p.id,
        name: p.name,
        orderedQty: p.reorderQty,
        qtyStr: String(p.reorderQty),
        stockLeftNote:
          p.stock <= p.lowThreshold
            ? `Low · ${p.stock} ${formatUnit(p.stock, p.unit, p.unitPlural)} left`
            : `In stock · ${p.stock} ${formatUnit(p.stock, p.unit, p.unitPlural)}`,
        unit: p.unit,
        unitPlural: p.unitPlural,
        price: p.price,
        priceStr: String(p.price),
      },
    ])
    setPickerOpen(false)
  }

  const validLines = lines.filter(l => l.orderedQty > 0 && l.price >= 0)
  const itemsTotal = validLines.reduce((sum, l) => sum + l.orderedQty * l.price, 0)

  const deliveryMeta =
    deliveryPreset === 'tomorrow'
      ? DELIVERY_PRESETS[0]
      : deliveryPreset === '2days'
        ? DELIVERY_PRESETS[1]
        : {
            label: customDate.trim() || dayFromNow(5),
            dueShort: `due ${customDate.trim() || dayFromNow(5)}`,
            dueBadge: `Due ${customDate.trim() || dayFromNow(5)}`,
          }

  const submitRef = useRef<() => void>(() => {})
  submitRef.current = () => {
    if (!validLines.length) return
    onCreate({
      vendorId: vendor.id,
      items: validLines.map(({ qtyStr: _q, priceStr: _p, ...rest }) => rest),
      expectedDelivery: deliveryMeta.label,
      dueShort: deliveryMeta.dueShort,
      dueBadge: deliveryMeta.dueBadge,
      paid,
      note,
      extras,
    })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (sheetRef.current) return
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        e.stopPropagation()
        submitRef.current()
      }
      if (e.altKey && e.code === 'KeyA' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        e.stopPropagation()
        setPickerOpen(o => !o)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  const subtitle =
    lowProducts.length > 0
      ? `${nextPoId} · for ${lowProducts.length} low-stock ${lowProducts.length === 1 ? 'product' : 'products'}`
      : `${nextPoId} · ${vendor.name}`

  return (
    <ModalShell
      title="Create purchase order"
      subtitle={subtitle}
      width={880}
      onClose={onClose}
      footer={
        <div className="flex gap-[8px] w-full">
          <Button fill variant="secondary" keys="Esc" onClick={onClose}>
            Cancel
          </Button>
          <Button
            fill
            keys={macKeys('Ctrl Enter')}
            disabled={!validLines.length}
            onClick={() => submitRef.current()}
          >
            Create purchase order
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-[16px] w-full">
        <div className="flex flex-col gap-[4px] w-full">
          <p className="font-medium leading-[1.2] text-primary text-body-medium tracking-[-0.28px]">
            Vendor *
          </p>
          <div className="h-[44px] rounded-[14px] border-2 border-strong bg-surface px-[16px] text-body-large leading-[1.2] flex items-center w-full">
            <p className="font-normal leading-[1.2] text-default text-body-medium">
              {vendor.name} · {vendor.area}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-[8px] w-full relative">
          <div className="flex items-center justify-between w-full">
            <p className="font-normal text-primary text-body-medium">Items</p>
            <button
              type="button"
              onClick={() => setPickerOpen(o => !o)}
              className="press flex gap-[8px] items-center cursor-pointer hover:underline"
            >
              <img alt="" className="block size-[16px]" src={VIMG.plusNavy} />
              <span className="font-normal text-brand text-body-medium">Add item</span>
              <Keys k={['Alt', 'A']} />
            </button>
          </div>

          {pickerOpen && (
            <div className="absolute right-0 top-[28px] z-20 w-[340px] rounded-[16px] border border-default bg-surface p-[8px] shadow-[0_12px_32px_--alpha(var(--color-black)/12%)] pop-in">
              {availableToAdd.length > 0 ? (
                <div className="flex flex-col max-h-[220px] overflow-y-auto no-scrollbar">
                  {availableToAdd.map((p, i) => (
                    <Fragment key={p.id}>
                      {i > 0 && <DottedLine />}
                      <button
                        type="button"
                        onClick={() => addProductLine(p)}
                        className="flex items-center justify-between px-[10px] py-[10px] rounded-[10px] text-left hover:bg-primary-50 cursor-pointer"
                      >
                        <div className="min-w-0 pr-[8px]">
                          <p className="truncate text-body-small-plus font-medium text-primary">{p.name}</p>
                          <p className="text-caption-plus text-tertiary">
                            In stock: {p.stock} {formatUnit(p.stock, p.unit, p.unitPlural)} · {inr(p.price)} / {p.unit}
                          </p>
                        </div>
                        <span className="shrink-0 text-body-small font-medium text-brand">+ Add</span>
                      </button>
                    </Fragment>
                  ))}
                </div>
              ) : (
                <p className="p-[10px] text-body-small text-tertiary">
                  All listed products from {vendor.name} are already in this order.
                </p>
              )}
            </div>
          )}

          <div className="border border-default rounded-[16px] px-[16px] py-[8px] w-full flex flex-col">
            <div className="flex gap-[16px] items-start py-[8px] text-tertiary text-body-medium w-full">
              <p className="flex-1 min-w-0">Product</p>
              <p className="w-[160px] shrink-0">Qty</p>
              <p className="w-[160px] shrink-0">Purchase price</p>
              <p className="w-[96px] shrink-0 text-right">Amount</p>
              <span className="w-[40px] shrink-0" />
            </div>
            <DottedLine />

            {lines.length === 0 ? (
              <p className="py-[20px] text-center text-body-small-plus text-placeholder">
                No items added yet. Click “+ Add item” to add products.
              </p>
            ) : (
              lines.map((line, i) => (
                <Fragment key={line.productId}>
                  {i > 0 && <DottedLine />}
                  <div className="flex gap-[16px] items-center py-[16px] w-full">
                    <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                      <p className="truncate font-medium text-primary text-body-medium">{line.name}</p>
                      <p
                        className={`text-body-small ${
                          line.stockLeftNote.startsWith('Low') ? 'text-danger-660' : 'text-tertiary'
                        }`}
                      >
                        {line.stockLeftNote}
                      </p>
                    </div>

                    <label className="bg-surface border-[1.5px] border-strong focus-within:border-brand flex h-[40px] items-center justify-between px-[16px] rounded-[12px] shrink-0 w-[160px]">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={line.qtyStr}
                        onChange={e =>
                          updateLine(line.productId, { qtyStr: e.target.value.replace(/[^\d.]/g, '') })
                        }
                        className="w-full min-w-0 bg-transparent outline-none font-medium text-primary text-body-medium"
                      />
                      <span className="text-tertiary text-body-medium shrink-0 ml-[6px]">
                        {formatUnit(line.orderedQty, line.unit, line.unitPlural)}
                      </span>
                    </label>

                    <label className="bg-surface border-[1.5px] border-strong focus-within:border-brand flex h-[40px] items-center justify-between px-[16px] rounded-[12px] shrink-0 w-[160px]">
                      <span className="font-medium text-primary text-body-medium">₹</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={line.priceStr}
                        onChange={e =>
                          updateLine(line.productId, { priceStr: e.target.value.replace(/[^\d.]/g, '') })
                        }
                        className="w-full min-w-0 bg-transparent outline-none font-medium text-primary text-body-medium ml-[2px]"
                      />
                      <span className="text-tertiary text-body-medium shrink-0 ml-[6px]">
                        / {line.unit}
                      </span>
                    </label>

                    <p className="font-medium text-primary text-body-medium text-right w-[96px] shrink-0">
                      {inr(line.orderedQty * line.price)}
                    </p>

                    <button
                      type="button"
                      onClick={() => removeLine(line.productId)}
                      aria-label={`Remove ${line.name}`}
                      className="press flex items-center justify-center rounded-[20px] shrink-0 size-[40px] hover:bg-danger-subtle cursor-pointer"
                    >
                      <img alt="" className="block size-[20px]" src={VIMG.deletePo} />
                    </button>
                  </div>
                </Fragment>
              ))
            )}

            <DottedLine />
            <PoTotals items={itemsTotal} count={validLines.length} value={extras} onChange={setExtras} paused={pickerOpen} onSheet={setSheet} />
          </div>
        </div>

        <div className="flex gap-[24px] items-start w-full">
          <div className="flex flex-1 flex-col gap-[8px] min-w-0">
            <p className="font-normal text-primary text-body-medium">Expected delivery</p>
            <div className="flex gap-[8px] items-center flex-wrap">
              {DELIVERY_PRESETS.map(p => {
                const active = deliveryPreset === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setDeliveryPreset(p.id)
                      setCustomOpen(false)
                    }}
                    className={`press rounded-[30px] px-[16px] py-[8px] text-body-medium font-medium leading-[1.2] tracking-[-0.28px] cursor-pointer transition-colors ${
                      active
                        ? 'bg-brand/10 text-brand'
                        : 'bg-surface border border-default text-label hover:border-brand/40'
                    }`}
                  >
                    {p.label}
                  </button>
                )
              })}
              <button
                type="button"
                onClick={() => {
                  setDeliveryPreset('custom')
                  setCustomOpen(o => !o)
                }}
                className={`press rounded-[30px] px-[16px] py-[8px] text-body-medium font-medium leading-[1.2] tracking-[-0.28px] cursor-pointer transition-colors ${
                  deliveryPreset === 'custom'
                    ? 'bg-brand/10 text-brand'
                    : 'bg-surface border border-default text-label hover:border-brand/40'
                }`}
              >
                {deliveryPreset === 'custom' ? customDate : '+ Select date'}
              </button>
            </div>
            {customOpen && deliveryPreset === 'custom' && (
              <div className="mt-[4px] max-w-[220px]">
                <TextField
                  value={customDate}
                  onChange={setCustomDate}
                  placeholder="e.g. 5 Dec"
                  className="!p-[10px] !rounded-[14px]"
                />
              </div>
            )}
          </div>

          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <label className="font-medium leading-[1.2] text-primary text-body-medium tracking-[-0.28px]">
              Note for vendor (optional)
            </label>
            <TextField
              value={note}
              onChange={setNote}
              placeholder="e.g. Please deliver before 10 AM"
            />
          </div>
        </div>

        <div className="border border-default rounded-[16px] flex gap-[16px] items-center p-[16px] w-full">
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <p className="font-medium text-primary text-body-medium">Already paid the vendor?</p>
            <p className="font-normal text-tertiary text-body-medium">
              Leave off if you will pay on delivery
            </p>
          </div>
          <Toggle on={paid} onChange={setPaid} />
        </div>
      </div>
    </ModalShell>
  )
}

// 24h · Stock received pop-up (Figma 5753:152364).
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import { TextField } from '../../components/ui/Field'
import ModalShell from '../../components/ui/ModalShell'
import Toggle from '../../components/ui/Toggle'
import { macKeys } from '../../components/platform'
import { ExtraRows, hasExtras, withExtras } from '../newbill/checkout/extras'
import { formatUnit, inr, type PurchaseOrder } from './data'

export default function StockReceivedModal({
  po,
  onClose,
  onConfirm,
}: {
  po: PurchaseOrder
  onClose: () => void
  onConfirm: (params: {
    receivedQtys: Record<string, number>
    billAmount: number
    paidNow: boolean
  }) => void
}) {
  const [qtys, setQtys] = useState<Record<string, string>>(() =>
    Object.fromEntries(po.items.map(i => [i.productId, String(i.orderedQty)])),
  )
  const [billEdited, setBillEdited] = useState(false)
  const [customBill, setCustomBill] = useState(String(po.amount))
  const [paidNow, setPaidNow] = useState(po.paid)

  const computedTotal = useMemo(
    () =>
      po.items.reduce((sum, item) => {
        const q = Math.max(0, Number(qtys[item.productId] || 0) || 0)
        return sum + q * item.price
      }, 0),
    [po.items, qtys],
  )

  const billDisplay = billEdited ? customBill : String(Math.round(withExtras(computedTotal, po)))
  const billNumber = Math.max(0, Number(billDisplay.replace(/[^\d.]/g, '')) || 0)

  const submitRef = useRef<() => void>(() => {})
  submitRef.current = () => {
    const parsedQtys = Object.fromEntries(
      po.items.map(item => [
        item.productId,
        Math.max(0, Number(qtys[item.productId] || 0) || 0),
      ]),
    )
    onConfirm({
      receivedQtys: parsedQtys,
      billAmount: billNumber,
      paidNow,
    })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        e.stopPropagation()
        submitRef.current()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  return (
    <ModalShell
      title="Stock received"
      subtitle={`${po.id} · ${po.vendorName}`}
      width={640}
      onClose={onClose}
      footer={
        <div className="flex gap-[8px] w-full">
          <Button fill variant="secondary" keys="Esc" onClick={onClose}>
            Cancel
          </Button>
          <Button fill keys={macKeys('Ctrl Enter')} onClick={() => submitRef.current()}>
            Add to stock
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-[16px] w-full">
        <p className="font-normal text-tertiary text-body-medium">
          Quantities are filled in from the order. Change any item that came short.
        </p>

        <div className="border border-default rounded-[16px] px-[16px] py-[8px] w-full flex flex-col">
          {po.items.map((item, idx) => {
            const qtyNum = Math.max(0, Number(qtys[item.productId] || 0) || 0)
            const diff = item.orderedQty - qtyNum
            return (
              <Fragment key={item.productId}>
                {idx > 0 && <DottedLine />}
                <div className="flex gap-[16px] items-center py-[16px] w-full">
                  <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                    <p className="truncate font-medium text-primary text-body-medium">{item.name}</p>
                    <p className="font-normal text-tertiary text-body-small">
                      Ordered {item.orderedQty} {formatUnit(item.orderedQty, item.unit, item.unitPlural)}
                    </p>
                    {diff > 0 && (
                      <p className="font-normal text-danger-570 text-body-small">
                        {diff} {formatUnit(diff, item.unit, item.unitPlural)} short · {inr(diff * item.price)} less
                      </p>
                    )}
                    {diff < 0 && (
                      <p className="font-normal text-success-700 text-body-small">
                        +{Math.abs(diff)} {formatUnit(Math.abs(diff), item.unit, item.unitPlural)} extra · {inr(Math.abs(diff) * item.price)} more
                      </p>
                    )}
                  </div>

                  <label className="bg-surface border-[1.5px] border-strong focus-within:border-brand flex h-[40px] items-center justify-between px-[16px] rounded-[12px] shrink-0 w-[160px]">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={qtys[item.productId] ?? ''}
                      onChange={e =>
                        setQtys(prev => ({
                          ...prev,
                          [item.productId]: e.target.value.replace(/[^\d.]/g, ''),
                        }))
                      }
                      className="w-full min-w-0 bg-transparent outline-none font-medium text-primary text-body-medium"
                    />
                    <span className="text-tertiary text-body-medium shrink-0 ml-[6px]">
                      {formatUnit(qtyNum, item.unit, item.unitPlural)}
                    </span>
                  </label>
                </div>
              </Fragment>
            )
          })}
          {hasExtras(po) && <><DottedLine /><div className="flex flex-col gap-[8px] py-[8px] w-full">
            <ExtraRows items={computedTotal} discount={po.discount} charges={po.charges} />
          </div></>}
        </div>

        <div className="flex flex-col gap-[4px] w-full">
          <label className="font-medium leading-[1.2] text-primary text-body-medium tracking-[-0.28px]">
            Bill amount *
          </label>
          <TextField
            prefix={<span className="text-default text-body-medium shrink-0">₹</span>}
            value={billDisplay}
            onChange={v => {
              setBillEdited(true)
              setCustomBill(v.replace(/[^\d.]/g, ''))
            }}
            inputProps={{ inputMode: 'numeric' }}
          />
          <p className="font-normal leading-[1.2] text-muted text-body-small tracking-[-0.24px]">
            Order was {inr(po.orderedAmount)}
          </p>
        </div>

        <div className="border border-default rounded-[16px] flex gap-[16px] items-center p-[16px] w-full">
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <p className="font-medium text-primary text-body-medium">Paid the vendor now?</p>
            <p className="font-normal text-tertiary text-body-medium">
              Turn on if you paid {inr(billNumber)} on delivery
            </p>
          </div>
          <Toggle on={paidNow} onChange={setPaidNow} />
        </div>

        <p className="font-normal text-tertiary text-body-small">
          Stock is added to each product as a new batch. {inr(billNumber)} is saved in Expenses as a stock purchase.
        </p>
      </div>
    </ModalShell>
  )
}

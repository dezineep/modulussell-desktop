// 24g · Purchase order created / View PO pop-up (Figma 5753:151743).
import { Fragment, useEffect, useRef } from 'react'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import ModalShell from '../../components/ui/ModalShell'
import { VENDOR_ICONS } from '../../components/ui/icons'
import { ExtraRows, hasExtras } from '../newbill/checkout/extras'
import { formatUnit, inr, type PurchaseOrder } from './data'

export default function PurchaseOrderCreatedModal({
  po,
  mode = 'created',
  onClose,
  onPrint,
  onShare,
}: {
  po: PurchaseOrder
  mode?: 'created' | 'view'
  onClose: () => void
  onPrint: () => void
  onShare: () => void
}) {
  const actionsRef = useRef({ onPrint, onShare })
  actionsRef.current = { onPrint, onShare }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
      const el = e.target as HTMLElement | null
      if (el?.closest('input, textarea, select')) return
      if (e.code === 'KeyP') {
        e.preventDefault()
        e.stopPropagation()
        actionsRef.current.onPrint()
      } else if (e.code === 'KeyW') {
        e.preventDefault()
        e.stopPropagation()
        actionsRef.current.onShare()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  return (
    <ModalShell
      title={mode === 'created' ? 'Purchase order created' : `Purchase order ${po.id}`}
      subtitle={`${po.id} · ${po.vendorName} · ${po.createdAt}`}
      width={560}
      onClose={onClose}
      footer={
        <div className="flex gap-[8px] w-full">
          <Button fill variant="secondary" keys="P" onClick={onPrint}>
            Print PO
          </Button>
          <Button fill variant="secondary" icon={VENDOR_ICONS.whatsapp} keys="W" onClick={onShare}>
            Share PO on WhatsApp
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-[16px] w-full">
        <div className="flex flex-col gap-[4px]">
          <p className="font-medium text-primary text-display leading-[normal]">{inr(po.amount)}</p>
          <p className="font-normal text-tertiary text-body-medium">
            {po.status === 'received'
              ? `${po.dueBadge} · ${po.paid ? 'Paid' : 'Unpaid'}`
              : po.paid
                ? 'Paid'
                : 'Not paid · pay on delivery'}
          </p>
        </div>

        <div className="border border-default rounded-[16px] px-[16px] py-[8px] w-full flex flex-col">
          {po.items.map((item, idx) => {
            const qty = po.status === 'received' ? (item.receivedQty ?? item.orderedQty) : item.orderedQty
            const unit = formatUnit(qty, item.unit, item.unitPlural)
            return (
              <Fragment key={item.productId}>
                {idx > 0 && <DottedLine />}
                <div className="flex items-center justify-between py-[10px] text-body-medium w-full">
                  <p className="text-tertiary">
                    {item.name} · {qty} {unit} × {inr(item.price)}
                  </p>
                  <p className="font-medium text-primary">{inr(qty * item.price)}</p>
                </div>
              </Fragment>
            )
          })}
          <DottedLine />
          <div className="flex items-center justify-between py-[10px] text-body-medium w-full">
            <p className="text-tertiary">Expected delivery</p>
            <p className="font-medium text-primary">{po.expectedDelivery}</p>
          </div>
          {hasExtras(po) && <><DottedLine /><div className="flex flex-col gap-[8px] py-[8px] w-full">
            <ExtraRows items={po.items.reduce((t, i) => t + (po.status === 'received' ? i.receivedQty ?? i.orderedQty : i.orderedQty) * i.price, 0)} discount={po.discount} charges={po.charges} />
          </div></>}
          <DottedLine />
          <div className="flex items-center justify-between py-[10px] text-body-medium w-full">
            <p className="text-tertiary">
              Order total · {po.items.length} {po.items.length === 1 ? 'item' : 'items'}
            </p>
            <p className="font-medium text-primary">{inr(po.amount)}</p>
          </div>
        </div>

        <p className="font-normal text-tertiary text-body-small leading-[1.4]">
          Send it to the vendor as a PDF on WhatsApp, or print it. Your store name, address and GSTIN come from Store settings.
        </p>
      </div>
    </ModalShell>
  )
}

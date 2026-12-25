// 24c · Delete N vendors confirmation pop-up (Figma 5753:146581).
import { useEffect, useRef } from 'react'
import Button from '../../components/ui/Button'
import ModalShell from '../../components/ui/ModalShell'
import { inr, type Vendor } from './data'

export default function DeleteVendorsModal({
  vendors,
  onClose,
  onConfirm,
}: {
  vendors: Vendor[]
  onClose: () => void
  onConfirm: () => void
}) {
  const n = vendors.length
  const openPos = vendors.flatMap(v =>
    v.purchaseOrders
      .filter(po => po.status === 'pending')
      .map(po => ({ vendorName: v.name, po })),
  )

  const confirmRef = useRef(onConfirm)
  confirmRef.current = onConfirm

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        e.preventDefault()
        e.stopPropagation()
        confirmRef.current()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  const noun = n === 1 ? 'vendor' : 'vendors'

  return (
    <ModalShell
      title={`Delete ${n} ${noun}?`}
      subtitle={vendors.map(v => v.name).join(' · ')}
      width={476}
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-[24px] w-full">
          <div className="relative h-0 w-full">
            <div className="absolute inset-x-0 top-[-1px] h-px bg-neutral-200" />
          </div>
          <div className="flex gap-[8px] w-full">
            <Button fill variant="secondary" keys="Esc" onClick={onClose}>
              Keep {noun}
            </Button>
            <Button
              fill
              variant="danger"
              keys="Enter"
              onClick={onConfirm}
              className="!bg-danger-500 hover:!bg-danger-620"
            >
              Delete {n} {noun}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-[16px] w-full">
        <div className="bg-neutral-800/5 rounded-[15px] p-[12px] w-full">
          <p className="font-normal leading-[1.4] text-label/68 text-body-small tracking-[-0.3px]">
            {n === 1
              ? 'This vendor is removed from your vendor list. Products, stock and past purchase orders stay as they are. You can’t undo this.'
              : 'They are removed from your vendor list. Products, stock and past purchase orders stay as they are. You can’t undo this.'}
          </p>
        </div>
        {openPos.map(({ vendorName, po }) => (
          <div key={po.id} className="bg-neutral-800/5 rounded-[15px] p-[12px] w-full">
            <p className="font-normal leading-[1.4] text-label/68 text-body-small tracking-[-0.3px]">
              {vendorName} has an open purchase order, {po.id} ({inr(po.amount)}, {po.dueShort}). You can still receive it after deleting.
            </p>
          </div>
        ))}
      </div>
    </ModalShell>
  )
}

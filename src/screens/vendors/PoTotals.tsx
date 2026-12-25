// Foot of a purchase order's item list (Create purchase order and Add expense › Stock purchase):
// discount and charges, the order total, and the Add charge / Add discount buttons with their Checkout pop-ups.
import { useRef, useState, type ReactNode } from 'react'
import DottedLine from '../../components/ui/DottedLine'
import { markDirty } from '../../components/ui/discardGuard'
import { useModalLayer } from '../../components/ui/ModalShell'
import { StagePortal } from '../../nav'
import { useKeys } from '../newbill/parts'
import { AddChargeModal, DiscountModal } from '../newbill/checkout/ChargeDiscountModals'
import { ExtraButtons, ExtraRows, hasExtras, withExtras, type Extras } from '../newbill/checkout/extras'
import { inr } from './data'

const CHARGES = [['Transport', 'Transport charges'], ['Labour', 'Labour charges'], ['Packaging', 'Packaging charges'], ['Other', 'Other charges']] as const

/** above the order's own pop-up, which leaves Esc to it */
function Layer({ children }: { children: ReactNode }) {
  useModalLayer()
  return <StagePortal><div className="fixed inset-0 z-[60]">{children}</div></StagePortal>
}

export default function PoTotals({ items, count, value, onChange, paused, onSheet }: {
  /** the items' total */ items: number; count: number
  value: Extras; onChange: (v: Extras) => void
  /** another pop-up has the keys */ paused?: boolean
  /** one of the two pop-ups opened or closed */ onSheet: (open: boolean) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const [sheet, setSheet] = useState<'charge' | 'discount' | null>(null)
  const show = (s: typeof sheet) => { setSheet(s); onSheet(!!s) }
  const open = (s: 'charge' | 'discount') => (e?: KeyboardEvent) => { if (paused || sheet) return; e?.preventDefault(); show(s) }
  const change = (v: Extras) => { markDirty(root.current); onChange(v); show(null) }
  useKeys({ 'Alt+r': open('charge'), 'Alt+k': open('discount') })
  const { discount = 0, charges = [] } = value
  const total = withExtras(items, value)
  return (
    <div ref={root} className="flex w-full flex-col gap-[8px] py-[8px]">
      {hasExtras(value) && <>
        <ExtraRows items={items} discount={Math.min(discount, items)} charges={charges} onRemoveCharge={i => onChange({ ...value, charges: charges.filter((_, j) => j !== i) })} />
        <DottedLine />
      </>}
      <div className="flex w-full items-center justify-between font-medium leading-[1.2] text-primary">
        <p className="text-body-medium">Order total · {count} {count === 1 ? 'item' : 'items'}</p>
        <p key={total} className="fade-in text-heading-h2">{inr(total)}</p>
      </div>
      <ExtraButtons discount={discount} onCharge={() => open('charge')()} onDiscount={() => open('discount')()} />
      {sheet && (
        <Layer>
          {sheet === 'charge'
            ? <AddChargeModal types={CHARGES} subtitle="Transport, labour or any other charge on this order" note="Added after discount"
                onClose={() => show(null)} onAdd={(name, amount) => change({ ...value, charges: [...charges, { name, amount }] })} />
            : <DiscountModal itemsTotal={items} current={discount} note="" onClose={() => show(null)} onApply={d => change({ ...value, discount: d })} />}
        </Layer>
      )}
    </div>
  )
}

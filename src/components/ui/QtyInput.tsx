// Web/Qty Input (Figma 5609:55435): the 112 × 36 pill used in every New Order row, tile and bill line.
// States: add (+), highlighted add ("Add ⏎"), stepper (− qty +, the number is typeable), weight ("1.5 kg").
import Kbd from './Kbd'

const MINUS = '/figma/53926041-9842-414f-b64d-29b2e05add22.svg'
const PLUS = '/figma/5e031b61-de27-4366-a451-1876f43fbf57.svg'
const BOX = 'flex h-[36px] w-[112px] shrink-0 items-center rounded-full'
const IDLE = 'bg-white shadow-[inset_0_0_0_1.5px_#c4c4c4]'

export type QtyInputProps = {
  qty?: number
  /** loose item: value + unit, e.g. ['1.5', 'kg']; clicking it reopens Enter quantity */
  weight?: [string, string]
  /** keyboard-highlighted row: the add state turns navy with an Enter key */
  active?: boolean
  onAdd: () => void
  onInc?: () => void
  onDec?: () => void
  onSet?: (n: number) => void
}

export default function QtyInput({ qty, weight, active, onAdd, onInc, onDec, onSet }: QtyInputProps) {
  if (weight)
    return (
      <button type="button" onClick={onAdd} className={`press ${BOX} ${IDLE} justify-center gap-[4px]`}>
        <span className="text-[16px] font-semibold leading-[20px] text-[#261f8e]">{weight[0]}</span>
        <span className="text-[14px] font-medium leading-[18px] text-[rgba(38,31,142,0.6)]">{weight[1]}</span>
      </button>
    )
  if (!qty)
    return active ? (
      <button type="button" onClick={onAdd} className={`press ${BOX} justify-center gap-[8px] bg-[#261f8e]`}>
        <span className="text-[14px] font-medium leading-[18px] text-white">Add</span>
        <span className="rounded-[4px] border border-white px-[4px] py-[2px] text-[11px] leading-[14px] text-white/80">Enter</span>
      </button>
    ) : (
      <button type="button" onClick={onAdd} aria-label="Add" className={`press ${BOX} ${IDLE} justify-center`}>
        <img alt="" className="block size-[16px]" src={PLUS} />
      </button>
    )
  return (
    <div className={`${BOX} ${IDLE} justify-between px-[4px]`}>
      <button type="button" onClick={onDec} aria-label="Remove one" className="press flex size-[28px] items-center justify-center rounded-full hover:bg-[rgba(38,31,142,0.06)]">
        <img alt="" className="block size-[16px]" src={MINUS} />
      </button>
      {onSet ? (
        <input value={qty} inputMode="numeric" aria-label="Quantity" onFocus={e => e.currentTarget.select()}
          onChange={e => { const d = e.target.value.replace(/\D/g, '').slice(0, 4); onSet(d ? Number(d) : 0) }}
          className="h-[32px] w-[40px] bg-transparent p-0 text-center text-[16px] font-semibold tabular-nums text-[#261f8e] outline-none" />
      ) : (
        <span key={qty} className="qty-pop text-[16px] font-semibold text-[#261f8e]">{qty}</span>
      )}
      <button type="button" onClick={onInc} aria-label="Add one" className="press flex size-[28px] items-center justify-center rounded-full hover:bg-[rgba(38,31,142,0.06)]">
        <img alt="" className="block size-[16px]" src={PLUS} />
      </button>
    </div>
  )
}

export { Kbd }

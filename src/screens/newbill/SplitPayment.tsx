// 03e · Split payment, right in the payment column of Checkout and Quick bill: how much by UPI, cash, card and others, and how much later.
// The QR under it is for the UPI part only (`qr`), and shows once that part is typed and is not more than the bill.
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { TextField } from '../../components/ui/Field'
import { SPLIT_WAYS as WAYS, creditDue, inr, payLabel, splitLeft, type SplitParts } from './payments'

type Way = keyof SplitParts
const each = <T,>(f: (k: Way) => T) => Object.fromEntries(WAYS.map(k => [k, f(k)])) as Record<Way, T>
/** Enter in these boxes collects a split that adds up (see Checkout's keys) */
export const SPLIT_BOX = 'split-amount'

export default function SplitPayment({ total, split, setSplit, customer, owed, billDate, qr }: {
  total: number; split: SplitParts | null; setSplit: (p: SplitParts) => void; qr: (amount: number) => ReactNode
  /** name of who pays the later part */ customer?: string; /** what they owed before this bill */ owed?: number
  /** the day the bill is for, when it is not today */ billDate?: Date
}) {
  // as typed ("12." on the way to 12.50); the bill gets the numbers
  const [typed, setTyped] = useState<Record<Way, string>>(() => each(k => String(split?.[k] || '')))
  const boxes = useRef<(HTMLInputElement | null)[]>([])
  const left = splitLeft(split, total), added = Math.round((total - left) * 100) / 100
  const set = (k: Way, v: string) => {
    const next = { ...typed, [k]: v.replace(/[^0-9.]/g, '') }
    setTyped(next)
    setSplit(each(w => Number(next[w]) || 0))
  }
  /** what is left goes into this empty box */
  const canFill = (k: Way) => !typed[k] && added > 0 && left > 0
  const fill = (k: Way) => set(k, String(left))
  // Enter: fills an empty box with the rest, else goes to the next one · ← → the box beside (from the end of what is typed) · ↑ ↓ the other row
  const onKeyDown = (i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const to = (j: number) => { const b = boxes.current[(j + WAYS.length) % WAYS.length]; b?.focus(); b?.select() }
    const { selectionStart: from, selectionEnd: till, value } = e.currentTarget, all = from === 0 && till === value.length
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') to([3, 3, 4, 0, 2][i])
    else if (e.key === 'ArrowRight' && (all || from === value.length)) to(i + 1)
    else if (e.key === 'ArrowLeft' && (all || till === 0)) to(i - 1)
    else if (e.key === 'Enter' && canFill(WAYS[i])) fill(WAYS[i])
    else if (e.key === 'Enter' && left) to(i + 1)
    else return
    e.preventDefault(); e.stopPropagation() // not the page's Enter or its item list
  }
  const [text, tone] = !total || left > 0 ? [`${inr(left)} left`, 'bg-warning-subtle text-warning'] : left ? [`${inr(-left)} too much`, 'bg-danger/10 text-danger'] : ['All set', 'bg-success/10 text-success']
  const upi = split?.upi ?? 0, later = split?.later ?? 0
  return (
    <>
      <div className="flex w-full items-center justify-between gap-[16px]">
        <p className="text-body-small text-placeholder">{inr(added)} of {inr(total)} added</p>
        <span role="status" className={`rounded-[30px] px-[8px] py-[4px] text-body-small font-medium leading-[1.2] ${tone}`}>{text}</span>
      </div>
      {/* two rows, so a big amount fits: three boxes, then two */}
      <div className="grid w-full grid-cols-6 gap-[8px]">
        {WAYS.map((k, i) => (
          <div key={k} className={`flex min-w-0 flex-col gap-[4px] ${i < 3 ? 'col-span-2' : 'col-span-3'}`}>
            <p className="text-body-medium font-medium leading-[1.2] text-secondary">{payLabel(k)}</p>
            <TextField value={typed[k]} onChange={v => set(k, v)} prefix="₹" placeholder="0" inputRef={el => { boxes.current[i] = el }}
              inputProps={{ name: SPLIT_BOX, autoFocus: !i && total > 0, inputMode: 'decimal', autoComplete: 'off', 'aria-label': `${payLabel(k)} amount`, onKeyDown: onKeyDown(i) }}
              suffix={canFill(k) && <button type="button" tabIndex={-1} onClick={() => { fill(k); boxes.current[i]?.focus() }} className="press shrink-0 text-body-small font-medium text-brand">Rest</button>} />
          </div>
        ))}
      </div>
      {later > 0 && <p className="text-body-small text-placeholder">{customer ? `${inr(later)} goes on ${customer}'s dues · due ${creditDue(billDate)}${owed ? ` · Already due ${inr(owed)}` : ''}` : `Choose the customer who pays ${inr(later)} later`}</p>}
      {upi > 0 && left >= 0 && (
        <div className="fade-in flex w-full flex-col items-center gap-[8px]">
          <p className="text-body-medium font-medium leading-[1.2] text-primary">Scan to pay {inr(upi)}</p>
          {qr(upi)}
        </div>
      )}
    </>
  )
}

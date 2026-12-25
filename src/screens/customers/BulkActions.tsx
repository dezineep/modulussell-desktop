// Customers › several ticked: Send reminder (R), Record payment (P), Delete (Del).
// Reminders and payments only make sense for customers who owe money, so customers without dues are skipped and
// named as skipped; Delete keeps customers who still owe money, so no unpaid amount disappears with them.
import { PersonRow } from '../../components/ui/PersonList'
import { useState } from 'react'
import Button from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import { Keys } from '../../components/ui/Kbd'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import DottedLine from '../../components/ui/DottedLine'
import { StagePortal } from '../../nav'
import { useKeys } from '../newbill/parts'
import { IMG, firstName, inr, type Customer } from './data'
import { TypeChip } from './parts'

export type BulkKind = 'remind' | 'pay' | 'delete'
type Method = 'Cash' | 'UPI' | 'Card'
const METHODS: { id: Method; icon: string }[] = [{ id: 'Cash', icon: IMG.cash }, { id: 'UPI', icon: IMG.upi }, { id: 'Card', icon: IMG.card }]

const owes = (c: Customer) => (c.due?.amount ?? 0) > 0
const names = (list: Customer[]) => list.length <= 2 ? list.map(c => firstName(c.name)).join(' and ') : `${firstName(list[0].name)}, ${firstName(list[1].name)} +${list.length - 2} more`

/** One customer line: name + phone on the left, `right` (due, amount field…) on the right. */
const Row = ({ c, right }: { c: Customer; right: React.ReactNode }) => <PersonRow name={c.name} sub={<>{c.phone}<TypeChip type={c.type} /></>} right={right} />

const DueText = ({ c }: { c: Customer }) => (
  <div className="flex shrink-0 flex-col items-end gap-[4px]">
    <p className={`text-body-medium font-medium ${c.due?.overdue ? 'text-danger-610' : 'text-primary'}`}>{inr(c.due?.amount ?? 0)}</p>
    <p className={`text-body-small ${c.due?.overdue ? 'text-danger-610' : 'text-placeholder'}`}>{c.due?.note}</p>
  </div>
)

const Skipped = ({ list, why }: { list: Customer[]; why: string }) => list.length
  ? <p className="w-full rounded-[16px] bg-neutral-60 px-[16px] py-[8px] text-body-small text-secondary">{names(list)} {list.length === 1 ? 'is' : 'are'} skipped · {why}</p>
  : null

const List = ({ children }: { children: React.ReactNode }) => (
  <div className="slim-scrollbar edge-bar flex min-h-0 max-h-[360px] w-full flex-col overflow-y-auto [&>*+*]:border-t [&>*+*]:border-dashed [&>*+*]:border-default">{children}</div>
)

export default function BulkActions({ kind, customers, onClose, onRemind, onPay, onDelete }: {
  kind: BulkKind
  customers: Customer[]
  onClose: () => void
  onRemind: (list: Customer[]) => void
  onPay: (payments: { c: Customer; amount: number }[], method: Method) => void
  onDelete: (list: Customer[]) => void
}) {
  const withDues = customers.filter(owes)
  const noDues = customers.filter(c => !owes(c))
  const [amounts, setAmounts] = useState<Record<string, string>>(() => Object.fromEntries(withDues.map(c => [c.id, String(c.due?.amount ?? 0)])))
  const [method, setMethod] = useState<Method>('Cash')

  const amt = (c: Customer) => Math.min(Number(amounts[c.id]?.replace(/[^\d.]/g, '') || 0), c.due?.amount ?? 0)
  const paying = withDues.filter(c => amt(c) > 0)
  const total = kind === 'pay' ? paying.reduce((s, c) => s + amt(c), 0) : withDues.reduce((s, c) => s + (c.due?.amount ?? 0), 0)

  const confirm = () => {
    if (kind === 'remind' && withDues.length) { onRemind(withDues); onClose() }
    if (kind === 'pay' && paying.length) { onPay(paying.map(c => ({ c, amount: amt(c) })), method); onClose() }
    if (kind === 'delete' && noDues.length) { onDelete(noDues); onClose() }
  }
  // payment has amount fields, so plain Enter stays in the field and Ctrl Enter saves; Alt 1–3 pick how they paid
  useKeys(kind === 'pay'
    ? { 'Ctrl+Enter': e => { e.preventDefault(); confirm() }, 'Alt+1': () => setMethod('Cash'), 'Alt+2': () => setMethod('UPI'), 'Alt+3': () => setMethod('Card') }
    : { Enter: e => { e.preventDefault(); confirm() } })

  const plural = (n: number) => `${n} customer${n === 1 ? '' : 's'}`
  const head = {
    remind: { title: 'Send payment reminder', subtitle: withDues.length ? `WhatsApp reminder to ${plural(withDues.length)} · ${inr(total)} due in all` : 'None of the selected customers owe money' },
    pay: { title: 'Record payment', subtitle: withDues.length ? `${plural(withDues.length)} with dues · edit what each one paid` : 'None of the selected customers owe money' },
    delete: { title: `Delete ${plural(noDues.length)}?`, subtitle: noDues.length ? 'Their past bills stay in Orders and Reports. This cannot be undone.' : 'Every selected customer still owes money' },
  }[kind]

  const action = kind === 'remind'
    ? <Button keys="Enter" disabled={!withDues.length} onClick={confirm}>Send {withDues.length > 1 ? `${withDues.length} reminders` : 'reminder'}</Button>
    : kind === 'pay'
      ? <Button keys="Ctrl Enter" disabled={!paying.length} onClick={confirm}>Save {paying.length ? `· ${inr(total)}` : 'payment'}</Button>
      : <Button variant="danger" keys="Enter" disabled={!noDues.length} onClick={confirm}>Delete {plural(noDues.length)}</Button>

  return (
    <StagePortal>
      <ModalShell fits width={600} title={head.title} subtitle={head.subtitle} onClose={onClose}
        footer={<PopupFooter hints={kind === 'pay' ? [{ k: 'Tab', label: 'Next amount' }] : []}
          actions={<><Button variant="secondary" keys="Esc" onClick={onClose}>Cancel</Button>{action}</>} />}>
        <div className="flex min-h-0 w-full flex-col gap-[16px]">
          {kind === 'remind' && <>
            <List>{withDues.map(c => <Row key={c.id} c={c} right={<DueText c={c} />} />)}</List>
            <Skipped list={noDues} why="no dues to remind about" />
          </>}

          {kind === 'pay' && withDues.length > 0 && <>
            <div className="flex w-full gap-[8px]">
              {METHODS.map((m, i) => (
                <button key={m.id} type="button" onClick={() => setMethod(m.id)}
                  className={`press flex flex-1 items-center justify-center gap-[8px] rounded-[16px] border-2 px-[16px] py-[8px] text-body-medium ${method === m.id ? 'border-brand bg-neutral-40 text-brand' : 'border-default text-default'}`}>
                  <img alt="" className="size-[18px]" src={m.icon} />{m.id}
                  <Keys k={['Alt', `${i + 1}`]} />
                </button>
              ))}
            </div>
            <List>
              {withDues.map((c, i) => (
                <Row key={c.id} c={c} right={
                  <div className="flex shrink-0 items-center gap-[16px]">
                    <div className="flex flex-col items-end gap-[4px]">
                      <p className="text-body-small text-placeholder">Due {inr(c.due?.amount ?? 0)}</p>
                      {amt(c) < (c.due?.amount ?? 0) && amt(c) > 0 && <p className="text-body-small text-warning-570">{inr((c.due?.amount ?? 0) - amt(c))} left</p>}
                    </div>
                    <TextField className="!w-[160px] !py-[8px]" prefix="₹" value={amounts[c.id] ?? ''}
                      onChange={v => setAmounts(a => ({ ...a, [c.id]: v.replace(/[^\d]/g, '') }))}
                      inputProps={{ inputMode: 'numeric', autoFocus: i === 0, 'aria-label': `${c.name} paid` }} />
                  </div>
                } />
              ))}
            </List>
            <DottedLine />
            <div className="flex w-full items-center justify-between text-body-medium">
              <span className="text-secondary">Collecting from {plural(paying.length)} · {method}</span>
              <span className="text-body-large font-medium text-primary">{inr(total)}</span>
            </div>
          </>}
          {kind === 'pay' && <Skipped list={noDues} why="nothing to collect" />}

          {kind === 'delete' && <>
            {noDues.length > 0 && <List>{noDues.map(c => <Row key={c.id} c={c} right={<p className="shrink-0 text-body-small text-placeholder">{c.orders} orders</p>} />)}</List>}
            <Skipped list={withDues} why={`${inr(total)} still due · record their payment first`} />
          </>}
        </div>
      </ModalShell>
    </StagePortal>
  )
}

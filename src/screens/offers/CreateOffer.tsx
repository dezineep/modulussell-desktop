// 14 · Offers · Create offer (Figma 4222:63591) and its pop-ups:
// 14b How rules work (3221:33827) · 14c/14d Add rule (3451:59886, 3451:60523) ·
// 14e Percentage (3451:61206) · Flat amount (same layout) · 14f Free item (3451:61900) · 14g filled (3452:60666).
// Picking Percentage / Flat / Free item opens only that option's pop-up; Waive delivery needs no setup.
import { moveByArrow } from '../../components/ui/arrowFields' // ↑ ↓ ← → move between the form's cards, chips and fields
import BackButton from '../../components/ui/BackButton'
import DeleteOffers from './DeleteOffers'
import ChooseProductsModal from './ChooseProductsModal'
import SelectMenu from '../../components/ui/SelectMenu'
import TabSwitcher from '../../components/ui/TabSwitcher'
import DateField from '../../components/ui/DateField'
import { fmtDate } from '../../components/ui/DateRangeModal'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import TopBar from '../../components/TopBar'
import Button from '../../components/ui/Button'
import Toggle from '../../components/ui/Toggle'
import PopupFooter from '../../components/ui/PopupFooter'
import { TextField, SearchField } from '../../components/ui/Field'
import { KBD_ENTER } from '../../components/ui/Kbd'
import { Modal, ModalHeader, ProductTile, useKeys } from '../newbill/parts'
import { PRODUCTS, byId } from '../newbill/data'

export type ActionKind = 'delivery' | 'percent' | 'flat' | 'item'
export type NewOffer = { name: string; kind: ActionKind; type: string; till: string; conditions: number }

type Rule = { cart?: { op: Op; amt: string }; dist?: { km: string }; /** `products`: only these count; none = every product */ qty?: { op: Op; n: string; unit: Unit; products?: string[] } }
type Op = 'At Least' | 'At Most'
type Unit = 'Kg' | 'Items'
const OPS = ['At Least', 'At Most'] as const
const SCOPE = ['All products', 'Specific products'] as const

const ICON = {
  cart: '/icons/offer-cart.svg', pin: '/icons/offer-pin.svg', box: '/icons/offer-package.svg', edit: '/icons/offer-edit.svg',
  trash: '/icons/trash.svg', info: '/icons/offer-info.svg',
  chev: '/figma/prod-chevron-right.svg',
}
const ACTIONS: { id: ActionKind; title: string; sub: string; icon: string }[] = [
  { id: 'delivery', title: 'Waive delivery charge', sub: 'Customer pays ₹0 for delivery', icon: '/figma/offer-truck.svg' },
  { id: 'percent', title: 'Percentage Discount', sub: 'Reduce the order total by a percentage', icon: '/figma/offer-discount.svg' },
  { id: 'flat', title: 'Flat Amount Discount', sub: 'Reduce the order total by a fixed amount', icon: '/figma/offer-rupee.svg' },
  { id: 'item', title: 'Free Item', sub: 'Add a specific item to the order for free', icon: '/figma/offer-box.svg' },
]
const WHERE = ['BUY website', 'Takeaway', 'Dine in'] as const
const DEMO_RULES: Rule[] = [
  { cart: { op: 'At Least', amt: '500' } },
  { dist: { km: '20' } },
  { cart: { op: 'At Least', amt: '2000' }, dist: { km: '5' }, qty: { op: 'At Least', n: '3', unit: 'Kg' } },
]
const inr = (v: string) => '₹' + Number(v || 0).toLocaleString('en-IN')
const num = (v: string) => v.replace(/[^0-9.]/g, '')
const conds = (r: Rule) => [
  r.cart && { icon: ICON.cart, label: 'Cart total', value: `${r.cart.op} ${inr(r.cart.amt)}` },
  r.dist && { icon: ICON.pin, label: 'Delivery distance', value: `Within ${r.dist.km} km` },
  r.qty && { icon: ICON.box, label: 'Item quantity', value: `${r.qty.op} ${r.qty.n} ${r.qty.unit === 'Kg' ? 'kg' : 'items'}${r.qty.products ? ` of ${r.qty.products.length === 1 ? byId[r.qty.products[0]]?.name : `${r.qty.products.length} products`}` : ''}` },
].filter(Boolean) as { icon: string; label: string; value: string }[]

const H = 'font-medium leading-[normal] text-[16px] text-black'
const SUB = 'font-normal leading-[normal] text-[12px] text-[#8a8989]'
const Req = () => <span className="font-bold text-[14px] text-[#fb2c36]">*</span>

/** Opening an offer from the list: the same screen as Create, filled from the offer (mock values for what the list row doesn't hold). */
function fromOffer(o: EditableOffer) {
  const n = Number(o.type.replace(/[^0-9]/g, '')) || 0
  const rules = o.conditions >= 3 ? DEMO_RULES : o.conditions === 2 ? [{ cart: { op: 'At Least' as Op, amt: '500' } }, { dist: { km: '5' } }] : o.conditions === 1 ? [{ cart: { op: 'At Least' as Op, amt: '500' } }] : []
  const free: Record<string, number> = {}
  if (o.kind === 'item') FREE_ITEMS.slice(0, Math.max(1, n)).forEach(p => { free[p.id] = 1 })
  return {
    name: o.name, kind: o.kind, rules, free,
    pct: { pct: o.kind === 'percent' ? String(n) : '20', cap: '2,000' },
    flat: o.kind === 'flat' ? String(n) : '100',
    end: o.till === '—' ? '' : `${o.till}, 2026`,
  }
}

export type EditableOffer = NewOffer & { id: string }

export default function CreateOffer({ onBack, onPublish, onDelete, editing }: { onBack: () => void; onPublish: (o: NewOffer) => void; onDelete?: () => void; editing?: EditableOffer }) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [init] = useState(() => (editing ? fromOffer(editing) : null))
  const [name, setName] = useState(init?.name ?? '')
  const [rules, setRules] = useState<Rule[]>(init?.rules ?? [])
  const [kind, setKind] = useState<ActionKind | null>(init?.kind ?? null)
  const [pct, setPct] = useState(init?.pct ?? { pct: '', cap: '' })
  const [flat, setFlat] = useState(init?.flat ?? '')
  const [free, setFree] = useState<Record<string, number>>(init?.free ?? {})
  const [where, setWhere] = useState<string[]>(['BUY website'])
  const [dates, setDates] = useState({ start: init ? '15 Jun, 2026' : fmtDate(new Date()), end: init ? init.end : '', limit: init ? '150' : '' })
  const [pop, setPop] = useState<null | { t: 'how' } | { t: 'rule'; i: number } | { t: 'percent' | 'flat' | 'item' }>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  const freeCount = Object.values(free).reduce((a, b) => a + b, 0)
  const subFor = (id: ActionKind) =>
    id === 'percent' && kind === 'percent' ? `${pct.pct}% off${pct.cap ? ` · up to ₹${pct.cap}` : ''}`
      : id === 'flat' && kind === 'flat' ? `₹${flat} off the order total`
        : id === 'item' && kind === 'item' && freeCount ? `${freeCount} free item${freeCount > 1 ? 's' : ''} added`
          : ACTIONS.find(a => a.id === id)!.sub
  const typeLabel = kind === 'delivery' ? 'Free Delivery' : kind === 'percent' ? `${pct.pct}% Discount` : kind === 'flat' ? `₹${flat} Flat Discount` : `${freeCount || 1} Free Item${freeCount > 1 ? "s" : ""}`

  const ready = !!name.trim() && !!kind
  const publish = () => {
    if (!ready) return
    if (!kind) return
    onPublish({ name: name.trim(), kind, type: typeLabel, till: dates.end ? dates.end.split(',')[0] : '—', conditions: rules.reduce((a, r) => a + conds(r).length, 0) })
  }
  useKeys({ Escape: () => { if (!pop && !confirmDelete) onBack() }, 'Ctrl+Enter': () => { if (!pop && !confirmDelete) publish() },
    'Alt+d': e => { if (editing && onDelete && !pop) { e.preventDefault(); setConfirmDelete(true) } } })

  const pick = (id: ActionKind) => { if (id === 'delivery') setKind('delivery'); else setPop({ t: id }) }

  return (
    <>
    <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[12px] pb-[24px]">
      <TopBar title="Offers" subtitle="Create and manage offers for your customers" />
      <div className="flex w-full items-center gap-[8px]">
        <BackButton label="Back to offers" onClick={onBack} />
        <div className="flex min-w-px flex-1 flex-col gap-[4px]">
          <p className="font-medium leading-[normal] text-[20px] text-black">{editing ? 'Edit Offer' : 'Create Product Offer'}</p>
          <p className="font-normal leading-[normal] text-[12px] text-[#777]">Set when it applies, what customers get, and any limits</p>
        </div>
        {editing && onDelete && <Button size="md" variant="secondary" icon="/icons/trash.svg" keys="Alt D" onClick={() => setConfirmDelete(true)}>Delete</Button>}
        <Button size="md" keys="Ctrl Enter" disabled={!ready} onClick={publish}>{editing ? 'Save changes' : 'Publish offer'}</Button>
      </div>

      <div onKeyDown={moveByArrow} className="fade-in flex min-h-0 flex-1 flex-col gap-[28px] overflow-y-auto slim-scrollbar edge-bar pb-[8px]">
        {/* Offer name */}
        <div className="flex flex-col gap-[8px]">
          <p className="flex gap-[4px]"><span className={H}>Offer Name</span><Req /></p>
          <TextField inputRef={nameRef} value={name} onChange={setName} placeholder="Type a name customers will see" />
        </div>

        {/* Rules */}
        <div className="flex flex-col gap-[12px]">
          <div className="flex items-end gap-[8px]">
            <div className="flex flex-1 flex-col gap-[4px]">
              <p className={H}>When should this apply?</p>
              <p className={SUB}>The customer gets this offer if they meet any one rule</p>
            </div>
            <button type="button" onClick={() => setPop({ t: 'how' })} className="press flex items-center gap-[4px] text-[12px] font-medium text-[#261f8e]">
              <img alt="" className="block size-[14px]" src={ICON.info} />How “Rules” work
            </button>
          </div>
          {rules.length ? (
            <div className="flex w-full items-stretch gap-[8px] pb-[4px] pr-[4px]">
              {rules.map((r, i) => (
                <div key={i} className="contents">
                  {i > 0 && <div className="flex items-center"><span className="rounded-[999px] bg-[#f0f0f0] px-[8px] py-[4px] text-[11px] font-medium text-[#737373]">OR</span></div>}
                  <RuleCard n={i + 1} rule={r} onEdit={() => setPop({ t: 'rule', i })} onDelete={() => setRules(l => l.filter((_, j) => j !== i))} />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-[16px] rounded-[20px] border border-dashed border-[#cbcbcb] px-[16px] py-[24px]">
              <p className="text-center text-[14px] text-[#8a8a8a]">No rules yet · the offer applies to every order</p>
              <Button size="md" onClick={() => setPop({ t: 'rule', i: -1 })}>Add a Rule</Button>
              <p className="text-[12px] text-[#8a8a8a]">Any one rule is enough · up to 3 rules</p>
            </div>
          )}
          {rules.length > 0 && <div className="flex items-center gap-[16px]">
            <Button size="md" variant="secondary" disabled={rules.length >= 3} onClick={() => setPop({ t: 'rule', i: -1 })}>Add Another Rule</Button>
            <p className="text-[12px] text-[#8a8a8a]">Any one rule is enough · up to 3 rules</p>
          </div>}
        </div>

        {/* What customers get */}
        <div className="flex flex-col gap-[8px]">
          <p className="flex gap-[4px]"><span className={H}>What customers get</span><Req /></p>
          <p className="text-[12px] text-[#939393]">Pick one</p>
          <div className="flex w-full gap-[8px]">
            {ACTIONS.map(a => {
              const on = kind === a.id
              return (
                <button key={a.id} type="button" aria-pressed={on} onClick={() => pick(a.id)}
                  className={`press flex min-w-px flex-1 flex-col gap-[8px] rounded-[16px] border-2 p-[16px] text-left transition-colors ${on ? 'border-[#261f8e] bg-[rgba(38,31,142,0.05)]' : 'border-[#e4e4e4] bg-white hover:border-[#c4c4c4]'}`}>
                  <span className="flex w-full items-center gap-[8px]">
                    <img alt="" className="block size-[24px] shrink-0" src={a.icon} />
                    <span className="min-w-px flex-1 truncate text-[16px] font-medium text-[#5b5b5b]">{a.title}</span>
                    {a.id !== 'delivery' && <img alt="" className="block size-[16px] shrink-0" src={ICON.chev} />}
                  </span>
                  <span className={`truncate text-[12px] ${on && a.id !== 'delivery' ? 'font-medium text-[#261f8e]' : 'text-[#939393]'}`}>{subFor(a.id)}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Where */}
        <div className="flex flex-col gap-[12px]">
          <div className="flex flex-col gap-[4px]">
            <p className={H}>Where should this apply?</p>
            <p className={SUB}>Pick where customers can use this offer</p>
          </div>
          <div className="flex gap-[8px]">
            {WHERE.map(w => {
              const on = where.includes(w)
              return (
                <button key={w} type="button" aria-pressed={on} onClick={() => setWhere(l => on ? (l.length > 1 ? l.filter(x => x !== w) : l) : [...l, w])}
                  className={`press rounded-[20px] border px-[16px] py-[8px] text-[12px] font-medium transition-colors ${on ? 'border-[rgba(38,31,142,0.66)] bg-[rgba(38,31,142,0.05)] text-[#261f8e]' : 'border-[rgba(129,129,129,0.2)] bg-[rgba(239,239,239,0.7)] text-[#797979]'}`}>{w}</button>
              )
            })}
          </div>
        </div>

        {/* Validity & usage limit */}
        <div className="flex flex-col gap-[12px]">
          <div className="flex flex-col gap-[4px]">
            <p className={H}>Validity &amp; usage limit <span className="font-normal text-[14px] text-[#8a8989]">(Optional)</span></p>
            <p className={SUB}>Leave empty to run the offer with no end date or order cap</p>
          </div>
          <div className="flex w-full gap-[16px]">
            {([['start', 'Start date'], ['end', 'End date']] as const).map(([k, label]) => (
              <label key={k} className="flex min-w-px flex-1 flex-col gap-[4px]">
                <span className="text-[12px] font-medium text-black">{label}</span>
                <DateField value={dates[k]} onChange={v => setDates(d => ({ ...d, [k]: v }))} placeholder="No date" title={k === 'start' ? 'Select Start Date' : 'Select End Date'} clearable />
              </label>
            ))}
            <label className="flex min-w-px flex-1 flex-col gap-[4px]">
              <span className="text-[12px] font-medium text-black">Usage limit</span>
              <TextField value={dates.limit} onChange={v => setDates(d => ({ ...d, limit: num(v) }))} placeholder="No limit" suffix={<span className="text-[14px] text-[#8a8989]">Orders</span>} />
            </label>
          </div>
        </div>
      </div>
    </main>

      {pop?.t === 'how' && <HowRulesModal onClose={() => setPop(null)} />}
      {pop?.t === 'rule' && (
        <RuleModal initial={pop.i >= 0 ? rules[pop.i] : undefined} onClose={() => setPop(null)}
          onSave={r => { setRules(l => pop.i >= 0 ? l.map((x, j) => (j === pop.i ? r : x)) : [...l, r]); setPop(null) }} />
      )}
      {pop?.t === 'percent' && (
        <PercentModal value={pct} onClose={() => setPop(null)} onSave={v => { setPct(v); setKind('percent'); setPop(null) }} />
      )}
      {pop?.t === 'flat' && (
        <FlatModal value={flat} onClose={() => setPop(null)} onSave={v => { setFlat(v); setKind('flat'); setPop(null) }} />
      )}
      {pop?.t === 'item' && (
        <FreeItemModal value={free} onClose={() => setPop(null)} onSave={v => { setFree(v); setKind('item'); setPop(null) }} />
      )}
    {confirmDelete && editing && onDelete && <DeleteOffers offers={[{ id: editing.id, name: editing.name, type: editing.type, till: editing.till }]} onDelete={onDelete} onClose={() => setConfirmDelete(false)} />}
    </>
  )
}

function RuleCard({ n, rule, onEdit, onDelete }: { n: number; rule: Rule; onEdit: () => void; onDelete: () => void }) {
  const c = conds(rule)
  return (
    <div className="flex min-w-px flex-1 flex-col rounded-[20px] border border-[#cbcbcb] bg-white px-[8px] pb-[8px] shadow-[0_3px_0_#e4e4e4]">
      <div className="flex items-center border-b border-[#f0f0f0] p-[8px]">
        <p className="flex flex-1 items-baseline gap-[8px]">
          <span className="text-[14px] font-medium text-black">Rule {n}</span>
          <span className="text-[12px] text-[#8a8a8a]">· {c.length > 1 ? `All ${c.length} must match` : '1 condition'}</span>
        </p>
        <button type="button" aria-label={`Edit rule ${n}`} onClick={onEdit} className="press rounded-[8px] hover:bg-[#f4f4fb]"><img alt="" className="block size-[32px]" src={ICON.edit} /></button>
        <button type="button" aria-label={`Delete rule ${n}`} onClick={onDelete} className="press ml-[8px] flex size-[32px] items-center justify-center rounded-[8px] hover:bg-[#fff1f1]"><img alt="" className="block size-[20px]" src={ICON.trash} /></button>
      </div>
      {c.map(x => (
        <div key={x.label} className="flex items-center gap-[8px] p-[8px]">
          <img alt="" className="block size-[32px] shrink-0 rounded-[8px] bg-[#f8f8f8] p-[4px]" src={x.icon} />
          <div className="flex flex-col gap-[4px]">
            <p className="text-[12px] text-[#737373]">{x.label}</p>
            <p className="text-[14px] font-medium text-black">{x.value}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ── Pop-ups ─────────────────────────────────────────────── */

const Footer = ({ onClose, onSave, label, disabled, left }: { onClose: () => void; onSave: () => void; label: string; disabled?: boolean; left?: string }) => (
  <PopupFooter hints={left ? [{ label: left }] : [{ k: 'Esc', label: 'Cancel' }, { icon: KBD_ENTER, label }]}
    actions={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={disabled} onClick={onSave}>{label}</Button></>} />
)

function CondRow({ icon, title, sub, on, onToggle, children, more }: { icon: string; title: string; sub: string; on: boolean; onToggle: (v: boolean) => void; children: ReactNode; /** under the fields */ more?: ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-[16px] rounded-[20px] border border-[#e4e4e4] p-[16px]">
      <div className="flex items-center gap-[8px]">
        <img alt="" className="-m-[4px] block size-[28px] shrink-0" src={icon} />
        <div className="flex flex-1 flex-col gap-[2px] pl-[4px]">
          <p className="text-[16px] font-medium leading-[1.2] text-[#2b2b2b]">{title}</p>
          <p className="text-[12px] text-[#8a8a8a]">{sub}</p>
        </div>
        <Toggle on={on} onChange={onToggle} />
      </div>
      {on && <div className="fade-in flex gap-[8px]">{children}</div>}
      {on && more}
    </div>
  )
}

/** Products an item-quantity rule counts: photos, names, and a button to change them. */
function ChosenProducts({ ids, onChange }: { ids: string[]; onChange: () => void }) {
  const list = ids.map(id => byId[id]).filter(Boolean)
  return (
    <div className="fade-in flex w-full items-center gap-[8px]">
      <div className="flex shrink-0 gap-[4px]">
        {list.slice(0, 4).map(p => <img key={p.id} alt="" src={p.img} className="block size-[40px] rounded-[8px] border border-[#ececf1] object-cover" />)}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <p className="text-[14px] font-medium leading-[1.2] text-[#2b2b2b]">{list.length} {list.length === 1 ? 'product' : 'products'} chosen</p>
        <p className="truncate text-[12px] leading-[1.2] text-[#8a8a8a]">{list.map(p => p.name).join(', ')}</p>
      </div>
      <Button variant="secondary" keys="/" onClick={onChange}>Change</Button>
    </div>
  )
}

function RuleModal({ initial, onClose, onSave }: { initial?: Rule; onClose: () => void; onSave: (r: Rule) => void }) {
  const [r, setR] = useState<Rule>(initial ?? { cart: { op: 'At Least', amt: '' } })
  const ok = conds(r).length > 0 && (!r.cart || +r.cart.amt > 0) && (!r.dist || +r.dist.km > 0) && (!r.qty || +r.qty.n > 0)
  const set = (p: Partial<Rule>) => setR(x => ({ ...x, ...p }))
  const [choosing, setChoosing] = useState(false)
  const [chosen, setChosen] = useState(initial?.qty?.products ?? []) // kept while switching All ↔ Specific
  const setProducts = (products?: string[]) => setR(x => ({ ...x, qty: x.qty && { ...x.qty, products } }))
  const save = () => { if (ok) onSave(r) }
  useKeys({
    Escape: () => { if (!choosing) onClose() }, Enter: () => { if (!choosing) save() },
    '/': e => { if (!choosing && r.qty?.products) { e.preventDefault(); setChoosing(true) } },
  })
  return (
    <>
    <Modal width={640} gap={24} onClose={onClose}>
      <ModalHeader title={initial ? 'Edit rule' : 'Add rule'} subtitle="Choose one or more conditions for this rule" onClose={onClose} />
      <div className="flex w-full flex-col gap-[8px]">
        <CondRow icon={ICON.cart} title="Cart Total" sub="Based on how much the customer is ordering" on={!!r.cart}
          onToggle={v => set({ cart: v ? { op: 'At Least', amt: '' } : undefined })}>
          {r.cart && <>
            <SelectMenu label="Cart total is" className="w-[144px]" value={r.cart.op} options={OPS} onChange={op => set({ cart: { ...r.cart!, op } })} />
            <TextField value={r.cart.amt} onChange={v => set({ cart: { ...r.cart!, amt: num(v) } })} placeholder="100" prefix="₹" inputProps={{ autoFocus: true, inputMode: 'decimal' }} />
          </>}
        </CondRow>
        <CondRow icon={ICON.pin} title="Delivery Distance" sub="Based on how far the customer is from your store" on={!!r.dist}
          onToggle={v => set({ dist: v ? { km: '' } : undefined })}>
          {r.dist && <>
            <div className="flex h-[44px] w-[144px] shrink-0 items-center rounded-[14px] border-2 border-[#e4e4e4] px-[16px] text-[16px] font-medium text-[#261f8e]">Within</div>
            <TextField value={r.dist.km} onChange={v => set({ dist: { km: num(v) } })} placeholder="5" suffix={<span className="text-[14px] leading-[1.2] text-[#261f8e]">Km</span>} inputProps={{ inputMode: 'decimal' }} />
          </>}
        </CondRow>
        <CondRow icon={ICON.box} title="Item Quantity" sub="Based on all or specific products purchased" on={!!r.qty}
          onToggle={v => set({ qty: v ? { op: 'At Least', n: '', unit: 'Kg', products: chosen.length ? chosen : undefined } : undefined })}
          more={r.qty && <>
            <TabSwitcher tabs={SCOPE} value={r.qty.products ? SCOPE[1] : SCOPE[0]}
              onChange={t => { if (t === SCOPE[0]) setProducts(undefined); else if (chosen.length) setProducts(chosen); else setChoosing(true) }} />
            {r.qty.products && <ChosenProducts ids={r.qty.products} onChange={() => setChoosing(true)} />}
          </>}>
          {r.qty && <>
            <SelectMenu label="Item quantity is" className="w-[144px]" value={r.qty.op} options={OPS} onChange={op => set({ qty: { ...r.qty!, op } })} />
            <TextField value={r.qty.n} onChange={v => set({ qty: { ...r.qty!, n: num(v) } })} placeholder="3" inputProps={{ inputMode: 'decimal' }} />
            <SelectMenu label="Unit" className="w-[112px]" value={r.qty.unit} options={['Kg', 'Items'] as const} onChange={unit => set({ qty: { ...r.qty!, unit } })} />
          </>}
        </CondRow>
      </div>
      <Footer onClose={onClose} onSave={save} label={initial ? 'Save rule' : 'Add this rule'} disabled={!ok} />
    </Modal>
    {choosing && <ChooseProductsModal value={chosen} onClose={() => setChoosing(false)} onSave={ids => { setChosen(ids); setProducts(ids); setChoosing(false) }} />}
    </>
  )
}

const FieldLabel = ({ children, optional }: { children: string; optional?: boolean }) => (
  <p className="text-[12px] font-medium text-black">{children}{optional ? <span className="font-normal text-[#8a8989]"> (Optional)</span> : <span className="text-[#fb2c36]"> *</span>}</p>
)

function PercentModal({ value, onClose, onSave }: { value: { pct: string; cap: string }; onClose: () => void; onSave: (v: { pct: string; cap: string }) => void }) {
  const [v, setV] = useState(value)
  const ok = +v.pct > 0 && +v.pct <= 100
  const save = () => { if (ok) onSave(v) }
  useKeys({ Escape: onClose, Enter: save })
  return (
    <Modal width={640} gap={24} onClose={onClose}>
      <ModalHeader title="Percentage Discount" subtitle="Reduce the order total by a percentage" onClose={onClose} />
      <div className="flex w-full flex-col gap-[16px]">
        <label className="flex flex-col gap-[4px]"><FieldLabel>Discount</FieldLabel>
          <TextField value={v.pct} onChange={x => setV(s => ({ ...s, pct: num(x) }))} placeholder="20" suffix={<span className="text-[14px] text-[#261f8e]">%</span>} inputProps={{ autoFocus: true, inputMode: 'decimal' }} />
        </label>
        <label className="flex flex-col gap-[4px]"><FieldLabel optional>Discount Cap</FieldLabel>
          <TextField value={v.cap} onChange={x => setV(s => ({ ...s, cap: x.replace(/[^0-9,]/g, '') }))} placeholder="No cap" prefix="₹" inputProps={{ inputMode: 'decimal' }} />
        </label>
      </div>
      <Footer onClose={onClose} onSave={save} label="Confirm" disabled={!ok} />
    </Modal>
  )
}

function FlatModal({ value, onClose, onSave }: { value: string; onClose: () => void; onSave: (v: string) => void }) {
  const [v, setV] = useState(value)
  const save = () => { if (+v > 0) onSave(v) }
  useKeys({ Escape: onClose, Enter: save })
  return (
    <Modal width={640} gap={24} onClose={onClose}>
      <ModalHeader title="Flat Amount Discount" subtitle="Reduce the order total by a fixed amount" onClose={onClose} />
      <label className="flex w-full flex-col gap-[4px]"><FieldLabel>Amount off</FieldLabel>
        <TextField value={v} onChange={x => setV(num(x))} placeholder="100" prefix="₹" inputProps={{ autoFocus: true, inputMode: 'decimal' }} />
      </label>
      <Footer onClose={onClose} onSave={save} label="Confirm" disabled={!(+v > 0)} />
    </Modal>
  )
}

const FREE_ITEMS = PRODUCTS.filter(p => p.kind !== 'weight').slice(0, 12)

function FreeItemModal({ value, onClose, onSave }: { value: Record<string, number>; onClose: () => void; onSave: (v: Record<string, number>) => void }) {
  const [sel, setSel] = useState(value)
  const [q, setQ] = useState('')
  const count = Object.values(sel).reduce((a, b) => a + b, 0)
  const save = () => { if (count) onSave(sel) }
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => search.current?.focus(), [])
  useKeys({ Escape: onClose, 'Ctrl+Enter': save })
  const bump = (id: string, d: number) => setSel(s => {
    const n = Math.max(0, (s[id] ?? 0) + d)
    const { [id]: _, ...rest } = s
    return n ? { ...rest, [id]: n } : rest
  })
  const list = FREE_ITEMS.filter(p => p.name.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Modal width={640} gap={24} onClose={onClose}>
      <ModalHeader title="Free Item" subtitle="Add a specific item to the order for free" onClose={onClose} />
      <div className="flex w-full flex-col gap-[16px]">
        <SearchField size="popup" inputRef={search} value={q} onChange={setQ} placeholder="Search Product....." />
        <div className="slim-scrollbar edge-bar grid max-h-[460px] grid-cols-3 gap-[16px] overflow-y-auto pb-[8px]">
          {list.map(p => (
            <ProductTile key={p.id} p={p} line={sel[p.id] ? { qty: sel[p.id], unit: 0 } : undefined}
              onAdd={() => bump(p.id, 1)} onInc={() => bump(p.id, 1)} onDec={() => bump(p.id, -1)} />
          ))}
          {!list.length && <p className="col-span-3 py-[24px] text-center text-[14px] text-[#8a8a8a]">No products match “{q}”</p>}
        </div>
      </div>
      <Footer onClose={onClose} onSave={save} label="Confirm" disabled={!count} left={count ? `${count} item${count > 1 ? 's' : ''} added` : 'Pick at least one item'} />
    </Modal>
  )
}

/* 14b · How rules work */
function HowRulesModal({ onClose }: { onClose: () => void }) {
  useKeys({ Escape: onClose, Enter: onClose })
  const Mini = ({ n, note, rows }: { n: number; note: string; rows: [string, string, string][] }) => (
    <div className="flex min-w-px flex-1 flex-col rounded-[12px] border border-[#cbcbcb] bg-white shadow-[0_3px_0_#e4e4e4]">
      <p className="flex gap-[8px] border-b border-[#f0f0f0] px-[8px] py-[8px]"><span className="text-[14px] font-medium">Rule {n}</span><span className="text-[12px] text-[#8a8a8a]">· {note}</span></p>
      {rows.map(([ic, l, v]) => (
        <div key={l} className="flex items-center gap-[8px] px-[8px] py-[8px]">
          <img alt="" className="block size-[28px]" src={ic} />
          <div><p className="text-[12px] text-[#737373]">{l}</p><p className="text-[13px] font-medium">{v}</p></div>
        </div>
      ))}
    </div>
  )
  const r1: [string, string, string][] = [[ICON.cart, 'Cart total', 'At least ₹2,500'], [ICON.pin, 'Delivery distance', 'Within 5 km']]
  const cust: [string, string, boolean, [boolean, boolean]][] = [
    ['Customer A', 'Cart ₹2,500 • 3Km away', true, [false, true]],
    ['Customer B', 'Cart ₹1,200 • 5Km away', false, [false, false]],
    ['Customer C', 'Cart ₹3,800 • 2Km away', true, [true, true]],
  ]
  return (
    <Modal width={882} gap={24} onClose={onClose}>
      <ModalHeader title="How ‘Rules’ Work" subtitle="Decide when your offer applies" onClose={onClose} />
      <div className="flex w-full gap-[32px]">
        <div className="flex min-w-px flex-1 flex-col gap-[16px]">
          <div className="flex flex-col gap-[4px]"><p className={H}>A Rule is a checklist</p><p className={SUB}>A Rule has one or more conditions. A customer must meet every condition in it.</p></div>
          <Mini n={1} note="Both must match" rows={r1} />
          <p className="self-center rounded-[999px] bg-[rgba(38,31,142,0.1)] px-[12px] py-[4px] text-[12px] font-medium text-[#261f8e]">Meets all conditions = Rule is met</p>
          <div className="flex flex-col gap-[4px]"><p className={H}>Add another Rule for another way to qualify</p><p className={SUB}>A customer only needs to meet one Rule to get the offer.</p></div>
          <div className="flex items-stretch gap-[8px]">
            <Mini n={1} note="Both must match" rows={r1} />
            <div className="flex items-center"><span className="rounded-[999px] bg-[#f0f0f0] px-[8px] py-[4px] text-[11px] font-medium text-[#737373]">OR</span></div>
            <Mini n={2} note="1 condition" rows={[[ICON.box, 'Item quantity', 'At least 3 kg of meat']]} />
          </div>
        </div>
        <div className="flex min-w-px flex-1 flex-col gap-[16px]">
          <div className="flex flex-col gap-[4px]"><p className={H}>Example: who gets free delivery?</p><p className={SUB}>Free delivery if either: the cart is ₹2,500+ and delivery is within 5km<br />Or the customer bought 3kg+ of meat.</p></div>
          <div className="flex flex-col gap-[8px]">
            {cust.map(([n, d, gets, rs]) => (
              <div key={n} className="flex flex-col gap-[8px] rounded-[16px] border border-[#e4e4e4] p-[8px]">
                <div className="flex items-center gap-[8px]">
                  <div className="flex-1"><p className="text-[14px] font-medium">{n}</p><p className="text-[11px] text-[#8a8a8a]">{d}</p></div>
                  <span className={`rounded-[999px] px-[8px] py-[4px] text-[12px] font-medium ${gets ? 'bg-[#e8f7ee] text-[#19894d]' : 'bg-[#fdecec] text-[#e20013]'}`}>{gets ? '✓ Gets offer' : '✕ No offer'}</span>
                </div>
                <div className="flex gap-[8px]">
                  {rs.map((ok, i) => <span key={i} className="rounded-[999px] bg-[#f0f0f0] px-[8px] py-[4px] text-[12px] text-[#404040]">Rule {i + 1} <span className={ok ? 'text-[#19894d]' : 'text-[#e20013]'}>{ok ? '✓' : '✕'}</span></span>)}
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-[8px]">
            <p className={H}>Quick Tips</p>
            {['Add a Rule when you want a completely separate way to qualify.', 'Add a condition when you want to make an existing Rule stricter.', 'You can have up to 3 Rules, each with up to 3 conditions.'].map(t => (
              <p key={t} className="flex gap-[8px] text-[12px] text-[#737373]"><span className="text-[#261f8e]">✓</span>{t}</p>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}

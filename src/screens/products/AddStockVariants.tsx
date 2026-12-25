// Add new stock · product with variants: filter chips, one box that fills every shown (or ticked) variant, and a
// two-column list. The number fields take digits only, so plain letters are free to act as shortcuts.
import { useRef, useState, type KeyboardEvent } from 'react'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Checkbox from '../../components/ui/Checkbox'
import DottedLine from '../../components/ui/DottedLine'
import { TextField } from '../../components/ui/Field'
import FilterChips from '../../components/ui/FilterChips'
import { Keys } from '../../components/ui/Kbd'
import { ROW_HOVER, ROW_ON } from '../../components/ui/rowStyles'
import { markDirty } from '../../components/ui/discardGuard'
import { LOW_AT, type VariantOption } from './data'

const ALL = 'all', LOW = 's:low', OUT = 's:out'
const digits = (x: string) => x.replace(/\D/g, '').replace(/^0+(?=\d)/, '')

/** Typed quantities, ticks and filters. Lives in the pop-up so its footer and Esc can use them. */
export function useVariantStock(variants: VariantOption[]) {
  const [adds, setAdds] = useState<Record<string, string>>({})
  const [ticked, setTicked] = useState<Set<string>>(new Set())
  const [filters, setFilters] = useState<string[]>([])

  // chips picked inside one option (S, M) widen the list; across options (S + Black) they narrow it
  const groups = new Map<string, string[]>()
  filters.forEach(f => { const g = f.slice(0, f.indexOf(':')); groups.set(g, [...(groups.get(g) ?? []), f]) })
  const has = (v: VariantOption, f: string) =>
    f === OUT ? v.stock <= 0 : f === LOW ? v.stock > 0 && v.stock <= (v.lowAlert ?? LOW_AT) : v.attrs[Number(f.slice(0, f.indexOf(':')))] === f.slice(f.indexOf(':') + 1)
  const shown = variants.filter(v => [...groups.values()].every(fs => fs.some(f => has(v, f))))

  const values = (variants[0]?.attrs ?? []).flatMap((_, i) => [...new Set(variants.map(v => v.attrs[i]))].map(label => ({ id: `${i}:${label}`, label })))
  const chips = [
    { id: ALL, label: 'All' },
    ...(variants.some(v => has(v, LOW)) ? [{ id: LOW, label: 'Running low' }] : []),
    ...(variants.some(v => has(v, OUT)) ? [{ id: OUT, label: 'Out of stock' }] : []),
    ...values,
  ]

  const additions: Record<string, number> = {}
  variants.forEach(v => { const n = Number(adds[v.id] || 0); if (n > 0) additions[v.id] = n })

  return {
    adds, ticked, filters, shown, chips, additions,
    total: variants.length,
    setAdd: (id: string, x: string) => setAdds(prev => ({ ...prev, [id]: digits(x) })),
    setMany: (ids: string[], x: string) => setAdds(prev => ({ ...prev, ...Object.fromEntries(ids.map(id => [id, x])) })),
    toggle: (id: string) => setTicked(prev => { const n = new Set(prev); if (!n.delete(id)) n.add(id); return n }),
    setTicked,
    // a filter change drops the ticks, so nothing hidden is ever edited by mistake (typed quantities stay)
    pick: (f: string) => { setTicked(new Set()); setFilters(prev => (f === ALL ? [] : prev.includes(f) ? prev.filter(x => x !== f) : [...prev, f])) },
  }
}

/** Shortcut cap on a control of the active row (same as the Products table). */
const Cap = ({ k, className }: { k: string; className: string }) => (
  <span aria-hidden className={`pointer-events-none absolute -top-[8px] flex h-[16px] min-w-[16px] items-center justify-center rounded-[4px] bg-brand px-[4px] text-caption font-medium leading-none text-inverse ${className}`}>{k}</span>
)

export default function AddStockVariants({ s, unit, onDetails }: { s: ReturnType<typeof useVariantStock>; unit: string; /** open one variant's stock sheet */ onDetails: (id: string) => void }) {
  const root = useRef<HTMLDivElement>(null)
  const [bulk, setBulk] = useState('')
  const [active, setActive] = useState(s.shown[0]?.id ?? '') // the row the cursor is in (it starts in the first one)
  const { shown, ticked } = s
  const allOn = shown.length > 0 && ticked.size === shown.length
  const target = ticked.size ? shown.filter(v => ticked.has(v.id)) : shown
  const half = Math.ceil(shown.length / 2)

  const input = (sel: string) => root.current?.querySelector<HTMLInputElement>(`${sel} input`)
  const focus = (el?: HTMLElement | null) => { el?.focus(); if (el instanceof HTMLInputElement) el.select() }
  const focusRow = (i: number) => focus(input(`[data-srow="${i}"]`))
  const tickAll = () => s.setTicked(allOn ? new Set() : new Set(shown.map(v => v.id)))
  const applyBulk = () => {
    if (!bulk || !target.length) return
    s.setMany(target.map(v => v.id), bulk === '0' ? '' : bulk)
    focusRow(shown.indexOf(target[0]))
    setBulk('')
  }

  const onKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const el = e.target as HTMLElement
    const run = (f: () => void) => { e.preventDefault(); e.stopPropagation(); f() }
    const rowEl = el.closest<HTMLElement>('[data-srow]')
    const i = rowEl ? Number(rowEl.dataset.srow) : -1
    const row = shown[i]
    if (e.code === 'KeyA') return run(tickAll)
    if (e.code === 'KeyE') return run(() => focus(input('[data-bulk]')))
    if (e.code === 'KeyF') return run(() => focus(root.current?.querySelector<HTMLElement>('[data-chips] button')))
    if (row) {
      const n = Number(s.adds[row.id] || 0)
      if (e.code === 'KeyX') return run(() => s.toggle(row.id))
      if (e.code === 'KeyD') return run(() => onDetails(row.id))
      if (e.key === '+' || e.key === '=') return run(() => { markDirty(el); s.setAdd(row.id, String(n + 1)) })
      if (e.key === '-') return run(() => { markDirty(el); s.setAdd(row.id, n > 1 ? String(n - 1) : '') })
    }
    if (!(el instanceof HTMLInputElement)) return // chips and buttons keep Enter; the app-wide arrows move between them
    if (el.closest('[data-bulk]')) {
      if (e.key === 'Enter') return run(() => (bulk ? applyBulk() : focusRow(0)))
      if (e.key === 'ArrowDown') return run(() => focusRow(0))
      return
    }
    if (!row) return
    const col = i < half ? 0 : half
    if (e.key === 'ArrowDown') return run(() => { if (i + 1 < (col ? shown.length : half)) focusRow(i + 1) })
    if (e.key === 'ArrowUp') return run(() => (i > col ? focusRow(i - 1) : focus(input('[data-bulk]'))))
    if (e.key === 'ArrowRight' && !col && el.selectionEnd === el.value.length) return run(() => focusRow(Math.min(i + half, shown.length - 1)))
    if (e.key === 'ArrowLeft' && col && el.selectionStart === 0) return run(() => focusRow(i - half))
    // Enter walks down both columns, then lands on Update stock
    if (e.key === 'Enter') return run(() => (i < shown.length - 1 ? focusRow(i + 1) : focus([...(root.current?.closest('[role="dialog"]')?.querySelectorAll<HTMLElement>('button[data-primary]:not([disabled])') ?? [])].pop())))
  }

  const renderRow = (v: VariantOption, i: number, first: boolean) => {
    const typed = Number(s.adds[v.id] || 0)
    const on = active === v.id
    return (
      <div key={v.id} data-srow={i} data-vid={v.id} onFocus={() => setActive(v.id)} onBlur={() => setActive('')}>
        {!first && <DottedLine />}
        <div className={`flex w-full items-center gap-[8px] px-[8px] py-[8px] ${on ? ROW_ON : `rounded-[12px] ${ROW_HOVER}`}`}>
          <span className="relative flex shrink-0">
            <Checkbox value={ticked.has(v.id)} onChange={() => s.toggle(v.id)} />
            {on && <Cap k="X" className="-left-[4px]" />}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <div className="flex items-start gap-[8px]" title={v.attrs.join(' · ')}>
              {v.attrs.map(a => <Badge key={a} tone={on ? 'navy' : 'grey'} onTint={on}>{a}</Badge>)}
            </div>
            <p className="text-body-small font-normal leading-[1.2] text-tertiary">
              {!!v.batches?.length && `${v.batches.length} ${v.batches.length === 1 ? 'batch' : 'batches'} · `}
              {typed > 0
                ? <>In stock {v.stock} → <span className="font-semibold text-success">{v.stock + typed} {unit}</span></>
                : <>In stock {v.stock} {unit}</>}
            </p>
          </div>
          <TextField size="sm" value={s.adds[v.id] ?? ''} onChange={x => s.setAdd(v.id, x)} placeholder="0"
            className={`!w-[88px] shrink-0 ${typed > 0 ? '!border-brand' : ''}`}
            inputProps={{ 'aria-label': `New stock for ${v.attrs.join(' / ')}`, inputMode: 'numeric', autoFocus: i === 0 }} />
          <button type="button" tabIndex={-1} onClick={() => onDetails(v.id)} title="Stock details (D)" aria-label={`Stock details of ${v.attrs.join(' / ')}`}
            className="press relative flex size-[24px] shrink-0 items-center justify-center">
            <span aria-hidden className={`block size-[16px] [mask:url(/figma/prod-chevron-right.svg)_center/contain_no-repeat] ${on ? 'bg-brand' : 'bg-neutral-490'}`} />
            {on && <Cap k="D" className="-right-[4px]" />}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div ref={root} onKeyDown={onKeys} data-esc-first={ticked.size ? '' : undefined} className="flex min-h-0 w-full flex-1 flex-col gap-[16px]">
      <div data-chips className="shrink-0">
        <FilterChips wrap options={s.chips} value={s.filters.length ? s.filters : [ALL]} onChange={s.pick} />
      </div>

      {/* one quantity for many: fills the ticked variants, or everything the chips show */}
      <div className="flex w-full shrink-0 items-center gap-[8px] rounded-[16px] bg-neutral-30 p-[8px]">
        <Checkbox value={allOn ? true : ticked.size > 0 ? 'mixed' : false} onChange={tickAll} />
        <p className="min-w-0 flex-1 truncate text-body-medium font-medium text-label">
          {ticked.size ? `${ticked.size} selected` : shown.length === s.total ? `${s.total} variants` : `${shown.length} of ${s.total} variants`}
        </p>
        <Keys k={['E']} />
        <div data-bulk className="flex shrink-0">
          <TextField size="sm" value={bulk} onChange={x => setBulk(digits(x))} placeholder="Same for all" suffix={<span className="text-body-small-plus text-tertiary">{unit}</span>}
            className="!w-[176px]" inputProps={{ 'aria-label': 'Same quantity for all', inputMode: 'numeric' }} />
        </div>
        <Button size="md" disabled={!bulk || !target.length} onClick={applyBulk}>
          {ticked.size ? `Fill ${ticked.size} selected` : `Fill all ${shown.length}`}
        </Button>
      </div>

      <div className="slim-scrollbar edge-bar min-h-0 flex-1 overflow-y-auto">
        {shown.length ? (
          <div className="flex w-full items-start gap-[16px]">
            <div className="min-w-0 flex-1">{shown.slice(0, half).map((v, i) => renderRow(v, i, i === 0))}</div>
            <div className="min-w-0 flex-1">{shown.slice(half).map((v, i) => renderRow(v, i + half, i === 0))}</div>
          </div>
        ) : <p className="py-[24px] text-center text-body-medium text-tertiary">No variant matches these filters</p>}
      </div>
    </div>
  )
}

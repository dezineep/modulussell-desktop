// Print labels for many products at once (Products → select → Print barcodes). Desktop take on mobile V11 / V12.
// Each selected product is a row with its own copies; one control sets copies for all, or "one per item in stock".
// Products without a barcode are flagged, and can get one here (per row, or all at once) before printing.
// Keys: ↑ ↓ pick a product · ← → its copies · Delete removes it · Alt G creates missing barcodes · Ctrl Enter prints.
import ProductPhoto from '../../components/ui/ProductPhoto'
import { useEffect, useMemo, useRef, useState } from 'react'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import Stepper from '../../components/ui/Stepper'
import TabSwitcher from '../../components/ui/TabSwitcher'
import Toast from '../../components/ui/Toast'
import LabelDesignView from '../settings/label/LabelDesignView'
import { FittedLabel } from '../settings/label/LabelSticker'
import { productContent } from '../settings/label/labelData'
import { useShop } from '../settings/label/useShop'
import { useSettingsState } from '../settings/settingsState'
import { codeMaker } from './ownCodes'
import type { Product } from './data'

type Mode = 'same' | 'stock'
type Row = { p: Product; copies: number }

/** codes one product prints: its own, or one per variant */
const codesOf = (p: Product) => (p.variants?.length ? p.variants.filter(v => v.barcode).length : p.barcode ? 1 : 0)
const missingOf = (p: Product) => (p.variants?.length ? p.variants.filter(v => !v.barcode).length : p.barcode ? 0 : 1)
const stockOf = (p: Product) => (p.variants?.length ? p.variants.reduce((s, v) => s + v.stock, 0) : p.stock ?? 0)
const withCodes = (p: Product, next: () => string): Product =>
  p.variants?.length
    ? { ...p, variants: p.variants.map(v => (v.barcode ? v : { ...v, barcode: next() })) }
    : p.barcode ? p : { ...p, barcode: next() }
/** what was chosen for the whole print; the next part starts with it */
export type PrintSettings = { mode: Mode; all: number; size: { w: string; h: string } | null }
const clamp = (n: number) => Math.max(0, Math.min(999, n))

export default function PrintLabelsModal({ products, range, start, onSaveBarcodes, onPrint, onClose }: {
  products: Product[]
  /** which of a longer list these are */ range?: { from: number; to: number; of: number }
  start?: PrintSettings
  /** products that got new barcodes here, to save back to the catalogue */
  onSaveBarcodes: (updated: Product[]) => void
  onPrint: (labels: number, products: number, used: PrintSettings) => void
  onClose: () => void
}) {
  const [rows, setRows] = useState<Row[]>(() => products.map(p => ({ p, copies: start?.mode === 'stock' ? clamp(stockOf(p)) : start?.all ?? 1 })))
  const [mode, setMode] = useState<Mode>(start?.mode ?? 'same')
  const [all, setAll] = useState(start?.all ?? 1)
  const [active, setActive] = useState(0)
  // the saved design; a size typed here is for this print only
  const { labelDesign } = useSettingsState()
  const shop = useShop()
  const [typedSize, setSize] = useState<{ w: string; h: string } | null>(start?.size ?? null)
  const size = typedSize ?? { w: String(labelDesign.widthMm), h: String(labelDesign.heightMm) }
  const design = { ...labelDesign, widthMm: Math.max(15, Number(size.w) || 0), heightMm: Math.max(10, Number(size.h) || 0) }
  const [designOpen, setDesignOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const list = useRef<HTMLDivElement>(null)

  const labelsOf = (r: Row) => r.copies * codesOf(r.p)
  const total = rows.reduce((s, r) => s + labelsOf(r), 0)
  const missing = rows.filter(r => missingOf(r.p) > 0)
  const ready = rows.filter(r => codesOf(r.p) > 0 && r.copies > 0).length
  const cur = rows[Math.min(active, rows.length - 1)]

  const setCopies = (i: number, n: number) => setRows(rs => rs.map((r, j) => (j === i ? { ...r, copies: clamp(n) } : r)))
  const setAllCopies = (n: number) => { setAll(clamp(n)); setRows(rs => rs.map(r => ({ ...r, copies: clamp(n) }))) }
  const pickMode = (m: Mode) => { setMode(m); if (m === 'stock') setRows(rs => rs.map(r => ({ ...r, copies: clamp(stockOf(r.p)) }))); else setAllCopies(all) }
  const remove = (i: number) => { setRows(rs => rs.filter((_, j) => j !== i)); setActive(a => Math.max(0, a >= i ? a - 1 : a)) }
  const create = (ids: string[]) => {
    const wanted = new Set(ids), next = codeMaker(), made = new Map(rows.filter(r => wanted.has(r.p.id)).map(r => [r.p.id, withCodes(r.p, next)]))
    if (!made.size) return
    setRows(rs => rs.map(r => ({ ...r, p: made.get(r.p.id) ?? r.p })))
    onSaveBarcodes([...made.values()])
    setToast(ids.length > 1 ? `Barcodes created for ${ids.length} products` : 'Barcode created')
  }
  const print = () => { if (!total) return; onPrint(total, ready, { mode, all, size: typedSize }) }

  // keyboard: the list owns ↑ ↓ / Delete; the focused row's stepper owns ← →
  const keys = useRef({ print, create, remove, rows, active, designOpen })
  keys.current = { print, create, remove, rows, active, designOpen }
  const focusRow = (i: number) => {
    const row = list.current?.querySelector<HTMLElement>(`[data-row="${i}"]`)
    row?.scrollIntoView({ block: 'nearest' })
    const st = row?.querySelector<HTMLElement>('[data-stepper]')
    if (st) st.focus()
    else if (document.activeElement instanceof HTMLElement && document.activeElement.closest('[data-stepper]')) {
      document.activeElement.blur()
    }
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = keys.current
      if (k.designOpen || (e.target as HTMLElement)?.tagName === 'INPUT') return
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); k.print() }
      else if (e.altKey && e.code === 'KeyG') { e.preventDefault(); k.create(k.rows.filter(r => missingOf(r.p)).map(r => r.p.id)) }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        e.stopPropagation()
        const n = Math.max(0, Math.min(k.rows.length - 1, k.active + (e.key === 'ArrowDown' ? 1 : -1)))
        setActive(n); focusRow(n)
      } else if (e.key === 'Delete' && k.rows.length > 1) { e.preventDefault(); k.remove(k.active) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const sub = useMemo(() => {
    const parts = [range ? `Products ${range.from} to ${range.to} of ${range.of}` : rows.length === 1 ? '1 product' : `${rows.length} products`]
    if (missing.length) parts.push(`${missing.length} without a barcode`)
    return parts.join(' · ')
  }, [rows.length, missing.length, range])

  return (
    <>
      <ModalShell width={1040} title="Print labels" subtitle={sub} onClose={onClose}
        footer={
          <PopupFooter hints={[{ k: ['↑', '↓'], label: 'Product' }, { k: ['←', '→'], label: 'Copies' }, { k: 'Delete', label: 'Remove' }]}
            actions={<>
              {missing.length > 0 && <Button size="md" variant="secondary" keys="Alt G" onClick={() => create(missing.map(r => r.p.id))}>{missing.length === 1 ? 'Create barcode' : `Create ${missing.length} barcodes`}</Button>}
              <Button size="md" disabled={!total} keys="Ctrl Enter" onClick={print}>{total ? `Print ${total} labels` : 'Print labels'}</Button>
            </>} />
        }>
        <div className="flex w-full gap-[24px] items-start">
          {/* Left: products */}
          <div className="flex min-w-0 flex-1 flex-col gap-[16px]">
            <div className="flex flex-wrap items-center justify-between gap-[12px] rounded-[15px] bg-neutral-30 p-[16px]">
              <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                <p className="text-body-medium font-medium text-ink">Copies for all products</p>
                <p className="text-body-small text-tertiary">{mode === 'stock' ? 'One label for every item you have in stock' : 'Every product gets the same number of labels'}</p>
              </div>
              <div className="flex shrink-0 items-center gap-[12px]">
                <TabSwitcher tabs={['same', 'stock'] as const} value={mode} onChange={pickMode} className="w-auto"
                  label={m => (m === 'same' ? 'Same for all' : 'One per item')} />
                {mode === 'same' && <Stepper label="copies for all" value={String(all)} onMinus={() => setAllCopies(all - 1)} onPlus={() => setAllCopies(all + 1)} />}
              </div>
            </div>

            <div ref={list} className="flex max-h-[420px] flex-col overflow-y-auto slim-scrollbar edge-bar">
              {rows.map((r, i) => {
                const miss = missingOf(r.p), codes = codesOf(r.p), vars = r.p.variants?.length
                return (
                  <div key={r.p.id} data-row={i} onClick={() => { setActive(i); focusRow(i) }}
                    className={`flex items-center gap-[16px] border-b border-dashed border-default px-[8px] py-[16px] last:border-b-0 ${i === active ? 'bg-brand/4 rounded-[12px]' : ''}`}>
                    <ProductPhoto src={r.p.img} className="size-[40px] rounded-[8px]" />
                    <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                      <p className="truncate text-body-medium font-medium text-ink">{r.p.name}</p>
                      {miss && !codes
                        ? <p className="text-body-small text-danger-500">No barcode yet</p>
                        : <p className="truncate text-body-small text-tertiary">
                            {vars ? `${codes} of ${vars} variants have a barcode` : r.p.barcode}
                            {vars && r.copies > 0 ? ` · ${labelsOf(r)} labels` : ''}
                          </p>}
                    </div>
                    {miss > 0 && <Button size="md" variant="secondary" className="!h-[40px] w-[160px] justify-center" onClick={e => { e.stopPropagation(); create([r.p.id]) }}>{codes ? `Create ${miss} more` : 'Create barcode'}</Button>}
                    {codes > 0 && <Stepper label={`copies of ${r.p.name}`} value={String(r.copies)} onMinus={() => setCopies(i, r.copies - 1)} onPlus={() => setCopies(i, r.copies + 1)} />}
                    <button type="button" aria-label={`Remove ${r.p.name}`} disabled={rows.length < 2} onClick={e => { e.stopPropagation(); remove(i) }}
                      className="press flex size-[32px] shrink-0 items-center justify-center rounded-full hover:bg-danger-500/6 disabled:opacity-30">
                      <img alt="" src="/icons/trash.svg" className="size-[16px]" />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Right: preview + label settings */}
          <div className="flex w-[320px] shrink-0 flex-col gap-[16px]">
            <div className="flex flex-col items-center gap-[8px] rounded-[15px] border border-default p-[16px]">
              {cur && codesOf(cur.p) > 0
                ? <FittedLabel design={design} content={productContent(shop, cur.p, cur.p.variants?.find(v => v.barcode))} maxW={286} maxH={180} />
                : <p className="py-[16px] text-body-small text-danger-500">Create a barcode to print this one</p>}
            </div>
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-[4px]">
                <p className="text-body-medium font-medium text-ink">Label size</p>
                <p className="text-body-small text-tertiary">Width × height, in mm</p>
              </div>
              <div className="flex items-center gap-[8px]">
                {(['w', 'h'] as const).map((k, j) => (
                  <span key={k} className="flex items-center gap-[8px]">
                    {j === 1 && <span className="text-body-small text-muted">×</span>}
                    <input value={size[k]} inputMode="numeric" aria-label={k === 'w' ? 'Label width' : 'Label height'}
                      onChange={e => setSize(({ ...size, [k]: e.target.value.replace(/\D/g, '').slice(0, 3) }))}
                      className="h-[40px] w-[56px] rounded-[12px] border-2 border-strong text-center text-body-medium outline-none focus:border-brand" />
                  </span>
                ))}
              </div>
            </div>
            <button type="button" onClick={() => setDesignOpen(true)} className="press flex items-center justify-between border-t border-dashed border-default pt-[16px] text-left">
              <span className="flex flex-col gap-[4px]">
                <span className="text-body-medium font-medium text-ink">Label design</span>
                <span className="text-body-small text-tertiary">Size, details and spacing on every label</span>
              </span>
              <img alt="" src="/figma/ap-chevron-right.svg" className="size-[16px]" />
            </button>
            <div className="flex items-center justify-between rounded-[15px] bg-neutral-30 p-[16px]">
              <span className="text-body-small text-tertiary">{ready} of {rows.length} products will print</span>
              <span className="text-body-medium font-semibold text-brand">{total} labels</span>
            </div>
          </div>
        </div>
      </ModalShell>
      {designOpen && <LabelDesignView onBack={() => { setDesignOpen(false); setSize(null) }} onToast={t => setToast(t.title)} />}
      {toast && <Toast title={toast} onClose={() => setToast(null)} className="fixed bottom-[32px] left-1/2 z-[70] -translate-x-1/2" />}
    </>
  )
}

// Feature products on BUY: all of them (Feature all toggle) or the selected ones (bulk bar · F). Mobile PL3.
// Products missing a photo, category or stock are listed by what they need; Enter on a row opens its fix.
import { useEffect, useRef, useState } from 'react'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import type { Product } from './data'

type Props = {
  products: Product[]
  /** true when only the selected products are being featured */
  selection?: boolean
  onConfirm: () => void
  onFixProduct: (p: Product) => void
  onClose: () => void
}

export function getIssues(p: Product) {
  const issues: string[] = []
  if (!p.img) issues.push('No photo')
  if (!p.categoryLeaf) issues.push('No category')
  if (p.stock == null || p.stock <= 0) issues.push('No stock')
  return issues
}

const items = (n: number) => `${n} product${n === 1 ? '' : 's'}`

export default function FeatureAllModal({ products, selection, onConfirm, onFixProduct, onClose }: Props) {
  const withIssues = products.map(p => ({ p, issues: getIssues(p) })).filter(x => x.issues.length > 0)
  const readyCount = products.length - withIssues.length
  const one = (need: string) => withIssues.filter(x => x.issues.length === 1 && x.issues[0] === need)
  const groups = [
    { label: 'Need more than one fix', list: withIssues.filter(x => x.issues.length > 1) },
    { label: 'Need photo', list: one('No photo') },
    { label: 'Need category', list: one('No category') },
    { label: 'Need stock', list: one('No stock') },
  ].filter(g => g.list.length > 0)
  // ↑ ↓ move through the products to fix, Enter opens the highlighted one (the page underneath never sees these keys)
  const flat = groups.flatMap(g => g.list.map(x => x.p))
  const [hi, setHi] = useState(-1)
  const listRef = useRef<HTMLDivElement>(null)
  const fix = (p: Product) => { onClose(); onFixProduct(p) }
  const nav = useRef({ flat, hi, fix })
  nav.current = { flat, hi, fix }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const { flat: f, hi: h, fix: go } = nav.current
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); e.stopImmediatePropagation()
        if (!f.length) return
        const n = e.key === 'ArrowDown' ? Math.min(f.length - 1, h + 1) : Math.max(0, h - 1)
        setHi(n)
        listRef.current?.querySelector<HTMLElement>(`[data-fix="${n}"]`)?.focus()
      } else if (e.key === 'Enter' && h >= 0 && f[h] && !(document.activeElement instanceof HTMLButtonElement && !document.activeElement.dataset.fix)) {
        e.preventDefault(); e.stopImmediatePropagation(); go(f[h])
      }
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])
  const confirm = useRef(() => {})
  confirm.current = () => { if (readyCount) { onConfirm(); onClose() } }
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); confirm.current() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  return (
    <ModalShell width={560} onClose={onClose}
      title={selection ? `Feature ${items(products.length)} on BUY?` : 'Feature all products on BUY?'}
      subtitle={`${readyCount} of ${items(products.length)} ready to list`}
      footer={<PopupFooter hints={[{ k: '↑ ↓', label: 'Pick a product to fix' }, { k: 'Enter', label: 'Fix' }]}
        actions={<Button size="md" disabled={!readyCount} keys="Ctrl Enter" onClick={() => confirm.current()}>
          {readyCount ? `Feature ${items(readyCount)} on BUY` : 'Fix products first'}
        </Button>} />}>
      <div ref={listRef} className="flex w-full flex-col gap-[16px]">
        <p className="rounded-[12px] bg-[#f2f2f6] px-[16px] py-[8px] text-[12px] text-[#646464]">
          Products need a photo, stock and a category to show on BUY. They join automatically once fixed.
        </p>
        {groups.map(g => (
          <div key={g.label} className="flex w-full flex-col">
            <p className="pb-[4px] text-[12px] font-medium text-[#2b2b2b]">{g.label} ({g.list.length})</p>
            {g.list.map(({ p, issues }) => { const i = flat.indexOf(p); return (
              <button key={p.id} type="button" data-fix={i} onClick={() => fix(p)} onFocus={() => setHi(i)} onMouseEnter={() => setHi(i)}
                className={`flex w-full items-center gap-[16px] rounded-[12px] border-b border-dashed border-[#e4e4e4] px-[8px] py-[8px] text-left last:border-b-0 outline-none ${hi === i ? 'bg-[rgba(38,31,142,0.06)]' : ''}`}>
                {p.img ? <img alt="" className="size-[48px] shrink-0 rounded-[12px] object-cover" src={p.img} /> : <span className="flex size-[48px] shrink-0 items-center justify-center rounded-[12px] bg-[#eeedf8]"><img alt="" src="/icons/package.svg" className="size-[24px]" /></span>}
                <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
                  <span className="truncate text-[14px] font-medium text-[#2b2b2b]">{p.name}</span>
                  <span className="truncate text-[12px] text-[#757575]">{p.price}<span className="text-[#e20013]">  ·  {issues.join('  ·  ')}</span></span>
                </span>
                <img alt="" className="size-[20px] shrink-0" src="/figma/prod-arrow-right-round.svg" />
              </button>
            ) })}
          </div>
        ))}
      </div>
    </ModalShell>
  )
}

// Feature products on BUY: all of them (Feature all toggle) or the selected ones (bulk bar · F). Mobile PL3.
// Products missing a photo, category or stock are listed by what they need; Enter on a row opens its fix.
import { useEffect, useRef } from 'react'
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
      footer={<PopupFooter hints={[{ k: 'Tab', label: 'Pick a product to fix' }]}
        actions={<Button size="md" disabled={!readyCount} keys="Ctrl Enter" onClick={() => confirm.current()}>
          {readyCount ? `Feature ${items(readyCount)} on BUY` : 'Fix products first'}
        </Button>} />}>
      <div className="flex w-full flex-col gap-[16px]">
        <p className="rounded-[12px] bg-[#f2f2f6] px-[16px] py-[8px] text-[12px] text-[#646464]">
          Products need a photo, stock and a category to show on BUY. They join automatically once fixed.
        </p>
        {groups.map(g => (
          <div key={g.label} className="flex w-full flex-col">
            <p className="pb-[4px] text-[12px] font-medium text-[#2b2b2b]">{g.label} ({g.list.length})</p>
            {g.list.map(({ p, issues }) => (
              <button key={p.id} type="button" onClick={() => { onClose(); onFixProduct(p) }}
                className="flex w-full items-center gap-[16px] border-b border-dashed border-[#e4e4e4] py-[8px] text-left last:border-b-0 hover:bg-[#fafafa] focus-visible:bg-[rgba(38,31,142,0.04)] outline-none">
                {p.img ? <img alt="" className="size-[48px] shrink-0 rounded-[12px] object-cover" src={p.img} /> : <span className="flex size-[48px] shrink-0 items-center justify-center rounded-[12px] bg-[#eeedf8]"><img alt="" src="/icons/package.svg" className="size-[24px]" /></span>}
                <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
                  <span className="truncate text-[14px] font-medium text-[#2b2b2b]">{p.name}</span>
                  <span className="truncate text-[12px] text-[#757575]">{p.price}<span className="text-[#e20013]">  ·  {issues.join('  ·  ')}</span></span>
                </span>
                <img alt="" className="size-[20px] shrink-0" src="/figma/prod-arrow-right-round.svg" />
              </button>
            ))}
          </div>
        ))}
      </div>
    </ModalShell>
  )
}

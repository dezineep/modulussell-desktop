// Details: what prints on the label, top to bottom. Drag the dots to change the order, click a row to open its settings.
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import DottedLine from '../../../components/ui/DottedLine'
import Expand from '../../../components/ui/Expand'
import Toggle from '../../../components/ui/Toggle'
import ItemOptions from './ItemOptions'
import { labelText, type LabelContent, type LabelItem, type LabelItemKey } from './labelData'
import { withItem, type LabelDraft } from './useLabelDraft'

const DETAIL: Record<LabelItemKey, { title: string; icon: string; empty?: string }> = {
  logo: { title: 'Logo', icon: 'st-9778b6bb824eae4c' },
  storeName: { title: 'Store name', icon: 'st-0767e65898e9671d' },
  address: { title: 'Store address', icon: 'st-beefe465325394c4' },
  phone: { title: 'Phone number', icon: 'st-b63fcf12efcd65de' },
  productName: { title: 'Product name', icon: 'st-22ef3693fbaf3a24' },
  batchNo: { title: 'Batch number', icon: 'st-e3e651395d5720ec' },
  mfgDate: { title: 'Made on', icon: 'hg-factory-01' },
  packedOn: { title: 'Packed on', icon: 'st-70509f2f5db0f54e' },
  bestBefore: { title: 'Expiry date', icon: 'st-b28e0fefd3972251' },
  barcode: { title: 'Barcode', icon: 'st-41d66f96bc07cc77' },
  price: { title: 'Price', icon: 'st-5be2b867e8bb0f11' },
  netQty: { title: 'Net quantity', icon: 'st-f7993afee54554dc' },
  vegMark: { title: 'Veg or non-veg', icon: 'st-0113ab261fc4fd01' },
  fssai: { title: 'FSSAI number', icon: 'st-579c5485d83f2c36', empty: 'Add your licence number' },
  productCode: { title: 'Product code', icon: 'st-e3b683f0ae8b0988' },
  customText: { title: 'Your own text', icon: 'st-d3595ed57541b1cb', empty: 'e.g. No exchange' },
}

export default function DetailsTab({ draft, content, selected, onSelect, onPickLogo }: {
  draft: LabelDraft; content: LabelContent; selected: LabelItemKey | null
  onSelect: (id: LabelItemKey | null) => void; onPickLogo: () => void
}) {
  const { design: d, change, live, drop } = draft
  const list = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState<LabelItemKey | null>(null)
  const on = d.items.filter(i => i.visible), off = d.items.filter(i => !i.visible)

  // picked on the label: bring its row into view
  useEffect(() => { list.current?.querySelector(`[data-row-id="${selected}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [selected])

  const place = (id: LabelItemKey, to: number) => (x: typeof d) => {
    const shown = x.items.filter(i => i.visible), it = shown.find(i => i.id === id)
    if (!it) return x
    const rest = shown.filter(i => i !== it)
    rest.splice(Math.max(0, Math.min(rest.length, to)), 0, it)
    return { ...x, items: [...rest, ...x.items.filter(i => !i.visible)] }
  }
  const drag = (e: PointerEvent) => {
    if (!dragging || !list.current) return
    const others = [...list.current.querySelectorAll<HTMLElement>('[data-on="true"]')].filter(r => r.dataset.rowId !== dragging)
    const to = others.filter(r => { const b = r.getBoundingClientRect(); return b.top + b.height / 2 < e.clientY }).length
    if (on.findIndex(i => i.id === dragging) !== to) live(place(dragging, to))
  }
  const end = () => { if (dragging) { setDragging(null); drop() } }

  const sub = (it: LabelItem) => {
    if (it.id === 'logo') return d.logoSrc === 'own' ? 'Your own logo' : content.billLogo ? 'Same as on bills' : 'Your store has no logo yet'
    if (it.id === 'barcode') return content.barcode
    if (it.id === 'price') return [it.showMrp && `MRP ₹${content.mrp}`, it.showSelling && `₹${content.price}`].filter(Boolean).join(' · ') || 'Turn on a price'
    return labelText(it, content) || DETAIL[it.id].empty
  }

  const row = (it: LabelItem, i: number): ReactNode => {
    const open = selected === it.id && it.visible && !dragging
    return (
      <div key={it.id}>
        {i > 0 && <DottedLine />}
        <div data-row-id={it.id} data-on={it.visible} className={`my-[4px] rounded-[12px] transition-colors ${dragging === it.id || open ? 'bg-[#f4f3fc]' : 'hover:bg-[rgba(38,31,142,0.03)]'}`}>
          <div className="flex items-center gap-[8px] p-[8px]">
            {it.visible && (
              <button type="button" aria-label={`Move ${DETAIL[it.id].title}. Up and down arrows change its place`} title="Drag to change the order"
                onPointerDown={e => { if (e.button) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDragging(it.id) }}
                onPointerMove={drag} onPointerUp={end} onPointerCancel={end}
                onKeyDown={e => {
                  const by = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
                  if (by) { e.preventDefault(); e.stopPropagation(); change(place(it.id, i + by), 'order') }
                }}
                data-grip className="flex size-[32px] shrink-0 cursor-grab touch-none items-center justify-center rounded-full outline-none hover:bg-[rgba(38,31,142,0.06)] focus-visible:bg-[rgba(38,31,142,0.1)] active:cursor-grabbing">
                <img alt="" src="/figma/hg-drag-drop-vertical.svg" className="size-[18px]" />
              </button>
            )}
            <button type="button" data-row-main aria-expanded={it.visible ? open : undefined}
              onClick={() => { if (!it.visible) change(x => withItem(x, it.id, { visible: true })); onSelect(open ? null : it.id) }}
              className={`flex min-w-0 flex-1 items-center gap-[16px] rounded-[8px] text-left outline-none focus-visible:ring-2 focus-visible:ring-[#261f8e]/60 ${it.visible ? '' : 'pl-[8px]'}`}>
              <img alt="" src={`/figma/${DETAIL[it.id].icon}.svg`} className="size-[22px] shrink-0" />
              <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
                <span className={`text-[14px] font-medium leading-[1.2] ${open ? 'text-[#261f8e]' : 'text-black'}`}>{DETAIL[it.id].title}</span>
                <span className="truncate text-[12px] leading-[1.2] text-[#757575]">{sub(it)}</span>
              </span>
            </button>
            <Toggle on={it.visible} onChange={v => { change(x => withItem(x, it.id, { visible: v })); if (v) onSelect(it.id) }} />
          </div>
          <Expand open={open}>
            <div data-panel={it.id} className="flex flex-col gap-[16px] px-[16px] pt-[8px] pb-[16px]">
              {open && <ItemOptions item={it} draft={draft} content={content} onPickLogo={onPickLogo} />}
            </div>
          </Expand>
        </div>
      </div>
    )
  }

  return (
    <div ref={list} className="flex w-full flex-col gap-[24px]">
      <section className="flex flex-col gap-[8px]">
        <div className="flex items-baseline justify-between gap-[16px]">
          <h3 className="text-[16px] font-medium leading-[1.2] text-black">On the label</h3>
          <p className="text-[12px] text-[#757575]">Prints in this order, top to bottom</p>
        </div>
        <div className="rounded-[15px] border border-[#e4e4e4] px-[8px]">{on.length ? on.map(row) : <p className="p-[16px] text-center text-[14px] text-[#757575]">Nothing prints yet. Turn on a detail below.</p>}</div>
      </section>
      {off.length > 0 && (
        <section className="flex flex-col gap-[8px]">
          <h3 className="text-[16px] font-medium leading-[1.2] text-black">More you can add</h3>
          <div className="rounded-[15px] border border-[#e4e4e4] px-[8px]">{off.map(row)}</div>
        </section>
      )}
    </div>
  )
}

/** @jsxImportSource react */ // the label prints as typed, in every app language
// One label drawn to scale (`scale` = px per mm), so every preview is the label that prints.
// Used by the Label design sheet, its layouts, and both Print label pop-ups.
import { useLayoutEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import { barcodeBars } from './barcodeBars'
import { BATCH_ITEMS, labelText, lineGap, type LabelContent, type LabelDesign, type LabelItem, type LabelItemKey } from './labelData'

/** normal letter height in mm on a 50 × 25 label; bars for the barcode, height for the logo */
const BASE_MM: Partial<Record<LabelItemKey, number>> = { logo: 5, storeName: 2, address: 1.5, phone: 1.5, productName: 2.4, barcode: 6, price: 2.9 }
const SELF = { left: 'flex-start', center: 'center', right: 'flex-end' } as const

/** How a detail is drawn: Label design adds picking, dragging and the resize dot through this. */
export type ItemWrap = (id: LabelItemKey) => { props: HTMLAttributes<HTMLDivElement>; className: string; extra?: ReactNode }

export default function LabelSticker({ design: d, content: c, scale, wrap, onFit, rootRef, className = '' }: {
  design: LabelDesign
  content: LabelContent
  scale: number
  wrap?: ItemWrap
  /** room the details need against the room there is (1 = exactly full), after every change */
  onFit?: (used: number) => void
  rootRef?: Ref<HTMLDivElement>
  className?: string
}) {
  const w = d.sideways ? d.heightMm : d.widthMm, h = d.sideways ? d.widthMm : d.heightMm
  const k = Math.min(2, Math.max(0.7, Math.min(w / 50, h / 25))) // details grow with the label
  const mm = (n: number) => n * scale
  const gap = mm(lineGap(d))
  const inner = useRef<HTMLDivElement>(null)
  const room = Math.max(1, mm(h - d.pad.top - d.pad.bottom))
  useLayoutEffect(() => { if (inner.current) onFit?.(inner.current.offsetHeight / room) })

  const draw = (it: LabelItem): ReactNode => {
    const size = mm((BASE_MM[it.id] ?? 1.4) * k * (it.sizePct / 100))
    if (it.id === 'logo') {
      const src = d.logoSrc === 'own' ? d.ownLogo : c.billLogo
      return src && <img alt="" draggable={false} src={src} className="block object-contain contrast-150 grayscale" style={{ height: size }} />
    }
    if (it.id === 'barcode') {
      if (!c.barcode) return null
      const { bars, total } = barcodeBars(c.barcode)
      return <>
        <svg viewBox={`0 0 ${total} 1`} preserveAspectRatio="none" shapeRendering="crispEdges" className="block w-full" style={{ height: size }}>
          {bars.map(([x, bw]) => <rect key={x} x={x} width={bw} height={1} />)}
        </svg>
        {it.showNumber && <p className="text-center tracking-[0.04em]" style={{ fontSize: mm(1.4 * k), lineHeight: 1.2 }}>{c.barcode}</p>}
      </>
    }
    if (it.id === 'price') {
      const save = c.mrp && c.mrp > c.price ? c.mrp - c.price : 0
      const mrp = it.showMrp && c.mrp, own = it.showSelling && c.price > 0
      if (!mrp && !own) return null
      return (
        <div style={{ fontSize: size, lineHeight: 1.2, textAlign: it.align }}>
          <p className="whitespace-nowrap">
            {mrp ? <span style={{ fontSize: '0.7em' }}>MRP ₹{c.mrp}</span> : null}
            {own && <span className={it.bold ? 'font-bold' : 'font-medium'} style={{ marginLeft: mrp ? '0.4em' : 0 }}>₹{c.price}</span>}
            {it.savings && save > 0 && <span style={{ fontSize: '0.6em', marginLeft: '0.6em' }}>Save ₹{save}</span>}
          </p>
          {it.inclTax && mrp ? <p style={{ fontSize: '0.45em', lineHeight: 1.2 }}>Incl. of all taxes</p> : null}
        </div>
      )
    }
    const text = labelText(it, c)
    return text && (
      <p className={`[overflow-wrap:anywhere] ${it.bold ? 'font-bold' : 'font-normal'}`} style={{
        fontSize: size, lineHeight: 1.2, textAlign: it.align, display: '-webkit-box', WebkitBoxOrient: 'vertical', overflow: 'hidden',
        WebkitLineClamp: it.id === 'productName' ? it.maxLines : 3,
      }}>{text}</p>
    )
  }

  const box = (it: LabelItem, inRow = false) => {
    const body = draw(it)
    if (!body) return null
    const own = wrap?.(it.id)
    const style: CSSProperties = {
      alignSelf: inRow ? undefined : SELF[it.align], maxWidth: `${it.widthPct}%`, width: it.id === 'barcode' ? `${it.widthPct}%` : undefined,
      transform: it.x || it.y ? `translate(${mm(it.x)}px, ${mm(it.y)}px)` : undefined,
    }
    return <div key={it.id} data-item={it.id} {...own?.props} style={{ ...style, ...own?.props.style }} className={`relative min-w-0 ${own?.className ?? ''}`}>{body}{own?.extra}</div>
  }

  const column = (items: LabelItem[]) => {
    const lines: LabelItem[][] = []
    for (const it of items) {
      const last = lines[lines.length - 1]
      if (last && BATCH_ITEMS.includes(it.id) && BATCH_ITEMS.includes(last[0].id)) last.push(it)
      else lines.push([it])
    }
    return lines.map(l => {
      if (l.length === 1) return box(l[0])
      const kids = l.map(it => box(it, true)).filter(Boolean)
      return kids.length > 0 && <div key={l[0].id} className="flex flex-wrap" style={{ alignSelf: SELF[l[0].align], justifyContent: SELF[l[0].align], columnGap: mm(1.2 * k) }}>{kids}</div>
    })
  }

  const shown = d.items.filter(i => i.visible)
  const side = d.layout === 'side-by-side'
  return (
    <div ref={rootRef} className={`relative shrink-0 overflow-hidden bg-white text-black ${className}`}
      style={{ width: mm(w), height: mm(h), padding: `${mm(d.pad.top)}px ${mm(d.pad.side)}px ${mm(d.pad.bottom)}px` }}>
      <div className="flex h-full w-full flex-col justify-center">
        <div ref={inner} className={side ? 'flex w-full items-center' : 'flex w-full flex-col'} style={{ gap: side ? mm(2) : gap }}>
          {side ? <>
            <div className="flex w-[45%] shrink-0 flex-col">{column(shown.filter(i => i.id === 'barcode'))}</div>
            <div className="flex min-w-0 flex-1 flex-col" style={{ gap }}>{column(shown.filter(i => i.id !== 'barcode'))}</div>
          </> : column(shown)}
        </div>
      </div>
    </div>
  )
}

/** The label at the largest size that fits a box, for previews. */
export function FittedLabel({ design, content, maxW, maxH, className = 'rounded-[4px] border border-[#e4e4e4]' }: {
  design: LabelDesign; content: LabelContent; maxW: number; maxH: number; className?: string
}) {
  const w = design.sideways ? design.heightMm : design.widthMm, h = design.sideways ? design.widthMm : design.heightMm
  return <LabelSticker design={design} content={content} scale={Math.min(maxW / w, maxH / h)} className={className} />
}

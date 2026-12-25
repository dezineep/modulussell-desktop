// Left side of Label design: the label at true proportions. Click a detail to pick it, drag to move, drag a corner dot to resize.
// Below it: the controls of the picked detail.
import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import Button from '../../../components/ui/Button'
import LabelControls from './LabelControls'
import LabelSticker, { type ItemWrap } from './LabelSticker'
import type { LabelContent, LabelItemKey } from './labelData'
import { clampSize, clampWidth, withItem, type LabelDraft } from './useLabelDraft'

type Grab = { id: LabelItemKey; kind: 'move' | 'size'; /** the dot dragged: 1 bottom right, -1 top left */ side: 1 | -1; px: number; py: number; x: number; y: number; size: number; width: number; boxW: number; boxH: number; perMm: number; stickerW: number; moved: boolean }

export default function LabelCanvas({ draft, content, selected, onSelect, onReset, onResetItem, onLayouts }: {
  draft: LabelDraft; content: LabelContent; selected: LabelItemKey | null
  onSelect: (id: LabelItemKey) => void; onReset: () => void; onResetItem: () => void; onLayouts: () => void
}) {
  const { design: d, live, drop, change, undo, redo, canUndo, canRedo } = draft
  const [zoom, setZoom] = useState(100)
  const [used, setUsed] = useState(0)
  const onFit = useCallback((u: number) => setUsed(p => (Math.abs(p - u) < 0.005 ? p : u)), [])
  const sticker = useRef<HTMLDivElement>(null)
  const grab = useRef<Grab | null>(null)

  // the grey area takes the height the pop-up has left; the label at 100% always fits in it
  const area = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 526, h: 256 })
  useLayoutEffect(() => {
    const el = area.current!, fit = () => setBox({ w: el.offsetWidth, h: el.offsetHeight })
    fit()
    const o = new ResizeObserver(fit)
    o.observe(el)
    return () => o.disconnect()
  }, [])

  const w = d.sideways ? d.heightMm : d.widthMm, h = d.sideways ? d.widthMm : d.heightMm
  const scale = Math.min((box.w - 48) / w, (box.h - 48) / h) * (zoom / 100)
  const tooMuch = used > 1.01
  const canShrink = d.items.some(i => i.visible && i.sizePct > 50)
  const fitAll = () => change(x => ({ ...x, items: x.items.map(i => ({ ...i, x: 0, y: 0, sizePct: Math.max(50, Math.floor((i.sizePct / used) * 0.97 / 5) * 5) })) }))

  const down = (id: LabelItemKey, kind: Grab['kind'], side: Grab['side'] = 1) => (e: PointerEvent<HTMLElement>) => {
    if (e.button) return
    e.stopPropagation(); e.preventDefault()
    ;(document.activeElement as HTMLElement | null)?.blur() // so the arrow keys move this detail
    onSelect(id)
    const it = d.items.find(i => i.id === id)!
    const s = sticker.current!.getBoundingClientRect(), b = e.currentTarget.closest('[data-item]')!.getBoundingClientRect()
    e.currentTarget.setPointerCapture(e.pointerId)
    grab.current = { id, kind, side, px: e.clientX, py: e.clientY, x: it.x, y: it.y, size: it.sizePct, width: it.widthPct, boxW: b.width, boxH: b.height, perMm: s.width / w, stickerW: s.width, moved: false }
  }
  const move = (e: PointerEvent<HTMLElement>) => {
    const g = grab.current
    if (!g) return
    const dx = e.clientX - g.px, dy = e.clientY - g.py
    if (!g.moved && Math.hypot(dx, dy) < 3) return
    g.moved = true
    const snap = (mm: number) => Math.round(mm * 2) / 2, out = dx * g.side, down = dy * g.side
    live(x => withItem(x, g.id, g.kind === 'move'
      ? { x: snap(g.x + dx / g.perMm), y: snap(g.y + dy / g.perMm) }
      // the barcode's height and width change apart; everything else keeps its shape
      : g.id === 'barcode'
        ? { sizePct: clampSize(g.size * (1 + down / g.boxH)), widthPct: clampWidth(g.width + (out * 200) / g.stickerW) }
        : { sizePct: clampSize(g.size * (1 + Math.max(out * 2 / g.boxW, down / g.boxH))) }))
  }
  const up = () => { if (grab.current?.moved) drop(); grab.current = null }

  const wrap: ItemWrap = id => ({
    props: { onPointerDown: down(id, 'move'), onPointerMove: move, onPointerUp: up, onPointerCancel: up, style: { touchAction: 'none' } },
    className: `cursor-grab rounded-[2px] outline outline-offset-2 active:cursor-grabbing ${id === selected ? 'z-10 bg-brand/6 outline-[1.5px] outline-brand' : 'outline-[1px] outline-transparent hover:outline-brand/40'}`,
    extra: id === selected && ([1, -1] as const).map(side => (
      <span key={side} role="presentation" title="Drag to resize" onPointerDown={down(id, 'size', side)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        className={`absolute flex size-[24px] cursor-nwse-resize touch-none items-center justify-center ${side > 0 ? '-right-[16px] -bottom-[16px]' : '-top-[16px] -left-[16px]'}`}>
        <span className="size-[12px] rounded-full border-2 border-white bg-brand shadow-[0_1px_4px_--alpha(var(--color-black)/30%)]" />
      </span>
    )),
  })

  return (
    <div className="flex h-full w-[560px] shrink-0 flex-col gap-[16px] rounded-[15px] border border-default p-[16px]">
      <div className="flex items-center gap-[8px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <p className="text-body-large font-medium leading-[1.2] text-black">{w} × {h} mm</p>
          <p className="text-body-small leading-[1.2] text-tertiary">Shown as it prints</p>
        </div>
        <Button variant="secondary" icon="/figma/hg-undo-03.svg" aria-label="Undo" title="Undo (Ctrl Z)" disabled={!canUndo} onClick={undo} className={canUndo ? '' : HISTORY_OFF} />
        <Button variant="secondary" icon="/figma/hg-redo-03.svg" aria-label="Redo" title="Redo (Ctrl Y)" disabled={!canRedo} onClick={redo} className={canRedo ? '' : HISTORY_OFF} />
        <Button variant="secondary" keys="L" onClick={onLayouts}>Layouts</Button>
        <Button variant="secondary" keys="R" onClick={onReset}>Reset all</Button>
      </div>

      <div ref={area} className="min-h-0 w-full flex-1 overflow-hidden rounded-[12px] bg-surface-subtle">
        <div className="flex size-full overflow-auto slim-scrollbar">
          <div className="m-auto p-[24px]">
            <LabelSticker design={d} content={content} scale={scale} wrap={wrap} onFit={onFit} rootRef={sticker} className="select-none rounded-[4px] shadow-[0_3px_12px_--alpha(var(--color-slate-930)/8%)]" />
          </div>
        </div>
      </div>

      <div className="flex h-[41px] w-full shrink-0 items-center gap-[8px]">
        {tooMuch ? <>
          <img alt="" src="/figma/st-36bb292a11323b62.svg" className="size-[20px] shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <p className="text-body-medium font-medium leading-[1.2] text-warning-770">Too much for this label</p>
            <p className="text-body-small leading-[1.2] text-warning-680">{canShrink ? 'Some of it will be cut off when printed' : 'Turn off a detail, or use a bigger label'}</p>
          </div>
          {canShrink && <Button variant="secondary" keys="F" onClick={fitAll} data-fit>Fit for me</Button>}
        </> : <p className="min-w-0 flex-1 text-body-small leading-[1.4] text-tertiary">Drag to move it. Drag a corner dot to change its size.</p>}
        <div className="flex shrink-0 items-center rounded-full border border-default bg-white">
          <ZoomBtn label="Zoom out" icon="/figma/53926041-9842-414f-b64d-29b2e05add22.svg" off={zoom <= 100} onClick={() => setZoom(z => z - 50)} />
          <span className="w-[40px] text-center text-body-small font-medium text-brand">{zoom}%</span>
          <ZoomBtn label="Zoom in" icon="/figma/5e031b61-de27-4366-a451-1876f43fbf57.svg" off={zoom >= 300} onClick={() => setZoom(z => z + 50)} />
        </div>
      </div>

      <LabelControls draft={draft} selected={selected} onReset={onResetItem} />
    </div>
  )
}

/** a disabled outline button stays an outline, only paler */
const HISTORY_OFF = '!bg-white opacity-40 shadow-[inset_0_0_0_1px_var(--color-brand)]'

const ZoomBtn = ({ label, icon, off, onClick }: { label: string; icon: string; off: boolean; onClick: () => void }) => (
  <button type="button" aria-label={label} title={label} disabled={off} onClick={onClick} className="press flex size-[32px] items-center justify-center rounded-full enabled:hover:bg-brand/6 disabled:opacity-30">
    <img alt="" src={icon} className="size-[14px]" />
  </button>
)

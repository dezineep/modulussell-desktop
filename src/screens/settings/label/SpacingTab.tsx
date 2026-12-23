// Spacing: blank space inside the label, and a fix for printers that print a little off.
import { useState } from 'react'
import Stepper from '../../../components/ui/Stepper'
import MmField from './MmField'
import { Card, Row, WithPicture } from './parts'
import { lineGap, type LabelDesign } from './labelData'
import type { LabelDraft } from './useLabelDraft'

type Part = 'top' | 'side' | 'bottom' | 'lines'

export default function SpacingTab({ draft }: { draft: LabelDraft }) {
  const { design: d, change } = draft
  const [part, setPart] = useState<Part | null>(null)
  const pad = (key: Part) => (v: number | null) => change(x => ({ ...x, pad: { ...x.pad, [key]: key === 'lines' ? v : v ?? 0 } }), `pad-${key}`)
  const on = (key: Part) => (focused: boolean) => setPart(p => (focused ? key : p === key ? null : p))
  const shift = (axis: 'x' | 'y', by: number) => change(x => ({ ...x, shift: { ...x.shift, [axis]: Math.min(5, Math.max(-5, x.shift[axis] + by)) } }))
  const { x, y } = d.shift
  const words = (n: number, less: string, more: string) => (n ? `${Math.abs(n)} mm ${n < 0 ? less : more}` : '0 mm')

  return (
    <>
      <Card title="Space inside the label" sub="Keeps the details away from the edge of the sticker">
        <WithPicture picture={<PadPicture d={d} part={part} />}>
          <div className="flex gap-[8px]">
            <MmField label="Top" value={d.pad.top} max={10} onChange={pad('top')} onFocus={on('top')} />
            <MmField label="Bottom" value={d.pad.bottom} max={10} onChange={pad('bottom')} onFocus={on('bottom')} />
          </div>
          <div className="flex gap-[8px]">
            <MmField label="Left and right" value={d.pad.side} max={10} onChange={pad('side')} onFocus={on('side')} />
            <MmField label="Between lines" value={d.pad.lines} auto={`Auto (${lineGap(d)})`} max={10} onChange={pad('lines')} onFocus={on('lines')} />
          </div>
        </WithPicture>
      </Card>

      <Card title="Print position" sub="Change this only if your printer prints a little off the sticker">
        <WithPicture picture={<ShiftPicture d={d} />}>
          <Row title="Left or right"><Stepper label="left or right" value={words(x, 'left', 'right')} onMinus={() => shift('x', -0.5)} onPlus={() => shift('x', 0.5)} /></Row>
          <Row title="Up or down"><Stepper label="up or down" value={words(y, 'up', 'down')} onMinus={() => shift('y', -0.5)} onPlus={() => shift('y', 0.5)} /></Row>
        </WithPicture>
      </Card>
    </>
  )
}

const PIC = { w: 168, h: 112 }

/** The blank border and the lines; the part being changed turns navy. */
function PadPicture({ d, part }: { d: LabelDesign; part: Part | null }) {
  const s = Math.min(PIC.w / d.widthMm, PIC.h / d.heightMm)
  const px = (mm: number) => Math.max(mm ? 4 : 0, mm * s * 1.5) // a little bigger than life, or 1 mm can't be seen
  const tone = (p: Part) => (part === p ? 'bg-[#261f8e]' : 'bg-[#d5d3ea]')
  const line = 'w-full rounded-[2px] bg-[#e4e4e4] flex-1 min-h-0'
  return (
    <div aria-hidden className="flex flex-col overflow-hidden rounded-[4px] bg-white outline outline-[#8a8989]" style={{ width: d.widthMm * s, height: d.heightMm * s }}>
      <span className={`shrink-0 transition-[height] ${tone('top')}`} style={{ height: px(d.pad.top) }} />
      <span className="flex min-h-0 flex-1">
        <span className={`shrink-0 transition-[width] ${tone('side')}`} style={{ width: px(d.pad.side) }} />
        <span className="flex min-w-0 flex-1 flex-col">
          {[0, 1, 2].map(i => <span key={i} className="contents">
            {i > 0 && <span className={`shrink-0 transition-[height] ${tone('lines')}`} style={{ height: px(lineGap(d)) }} />}
            <span className={line} />
          </span>)}
        </span>
        <span className={`shrink-0 transition-[width] ${tone('side')}`} style={{ width: px(d.pad.side) }} />
      </span>
      <span className={`shrink-0 transition-[height] ${tone('bottom')}`} style={{ height: px(d.pad.bottom) }} />
    </div>
  )
}

/** Dashed = the sticker, navy = where the print lands on it. */
function ShiftPicture({ d }: { d: LabelDesign }) {
  const s = Math.min((PIC.w - 48) / d.widthMm, (PIC.h - 32) / d.heightMm)
  return (
    <div aria-hidden className="relative rounded-[4px] border border-dashed border-[#8a8989] bg-white" style={{ width: d.widthMm * s, height: d.heightMm * s }}>
      <div className="absolute inset-[4px] flex flex-col justify-center gap-[8px] rounded-[4px] bg-[rgba(38,31,142,0.1)] p-[8px] transition-transform duration-200"
        style={{ transform: `translate(${d.shift.x * s}px, ${d.shift.y * s}px)` }}>
        <span className="h-[4px] w-1/2 rounded-full bg-[#261f8e]" /><span className="h-[4px] w-full rounded-full bg-[#261f8e]" />
      </div>
    </div>
  )
}

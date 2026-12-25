// Size and paper: the sticker's size, and how the stickers sit on the roll or the A4 sheet.
import FilterChips from '../../../components/ui/FilterChips'
import Stepper from '../../../components/ui/Stepper'
import TabSwitcher from '../../../components/ui/TabSwitcher'
import MmField from './MmField'
import { Card, Row, WithPicture } from './parts'
import { A4, LABEL_SIZES, fillA4, paperUse, type LabelDesign, type Paper, type PaperKind } from './labelData'
import type { LabelDraft } from './useLabelDraft'

const PAPER: Record<PaperKind, { name: string; sub: string }> = {
  roll: { name: 'Sticker roll', sub: 'For a label printer. It prints one row of stickers at a time' },
  sheet: { name: 'A4 sticker sheet', sub: 'For a normal office printer with sticker paper' },
}

export default function SizeTab({ draft }: { draft: LabelDraft }) {
  const { design: d, change } = draft
  const p = d.papers[d.paper], sheet = d.paper === 'sheet'
  // the sheet is filled again for the new sticker size
  const setSize = (w: number, h: number, key = '') => change(x => ({
    ...x, widthMm: w, heightMm: h, papers: { ...x.papers, sheet: fillA4(w, h, x.papers.sheet.gapX, x.papers.sheet.gapY) },
  }), key)
  const setPaper = (patch: Partial<Paper>, key = '') => change(x => ({ ...x, papers: { ...x.papers, [x.paper]: { ...x.papers[x.paper], ...patch } } }), key)
  const field = (key: keyof Paper, label: string, max: number) => <MmField label={label} value={p[key]} max={max} onChange={v => setPaper({ [key]: v ?? 0 }, `paper-${key}`)} />
  const count = (key: 'across' | 'down', max: number) => (
    <Stepper label={key === 'across' ? 'stickers side by side' : 'rows of stickers'} value={String(p[key])}
      onMinus={() => setPaper({ [key]: Math.max(1, p[key] - 1) })} onPlus={() => setPaper({ [key]: Math.min(max, p[key] + 1) })} />
  )
  const use = paperUse(d), over = sheet && (use.w > A4.w || use.h > A4.h)
  const total = p.across * (sheet ? p.down : 1)
  const size = `${d.widthMm} × ${d.heightMm}`

  return (
    <>
      <Card title="Sticker size" sub="Match the size written on your sticker packet">
        <FilterChips wrap still value={size} options={LABEL_SIZES.map(s => ({ id: s as string, label: s }))}
          onChange={s => { const [w, h] = s.split(' × ').map(Number); setSize(w, h) }} />
        <div className="flex gap-[8px]">
          <MmField label="Width" value={d.widthMm} min={15} max={150} step={1} onChange={v => setSize(v ?? 50, d.heightMm, 'w')} />
          <MmField label="Height" value={d.heightMm} min={10} max={150} step={1} onChange={v => setSize(d.widthMm, v ?? 25, 'h')} />
        </div>
        <Row title="Print direction" sub="Sideways turns the details to run along the height">
          <TabSwitcher tabs={['Straight', 'Sideways'] as const} value={d.sideways ? 'Sideways' : 'Straight'} className="w-[232px]"
            onChange={v => change(x => ({ ...x, sideways: v === 'Sideways' }))} />
        </Row>
      </Card>

      <Card title="Paper" sub={PAPER[d.paper].sub}>
        <TabSwitcher tabs={['roll', 'sheet'] as const} value={d.paper} label={k => PAPER[k].name} onChange={k => change(x => ({ ...x, paper: k }))} />
        <WithPicture picture={<PaperPicture d={d} />}>
          <Row title="Side by side">{count('across', sheet ? 20 : 6)}</Row>
          {sheet && <Row title="Rows">{count('down', 40)}</Row>}
          <div className="flex gap-[8px]">
            {field('left', 'Blank on left', 50)}
            {field('top', 'Blank on top', 50)}
          </div>
          <div className="flex gap-[8px]">
            {field('gapX', 'Gap side by side', 20)}
            {field('gapY', 'Gap between rows', 20)}
          </div>
        </WithPicture>
        <div className="flex items-center justify-between gap-[16px]">
          <p className={`text-body-small leading-[1.4] ${over ? 'text-danger-670' : 'text-tertiary'}`}>
            {over ? 'These stickers go past the edge of an A4 sheet'
              : sheet ? `${total} ${total === 1 ? 'sticker' : 'stickers'} on one A4 sheet`
              : `${total} ${total === 1 ? 'sticker' : 'stickers'} each time it prints · paper ${use.w + p.left} mm wide`}
          </p>
          {sheet && <button type="button" onClick={() => setPaper(fillA4(d.widthMm, d.heightMm, p.gapX, p.gapY))} className="shrink-0 text-body-medium font-medium text-brand hover:underline">Fill the sheet</button>}
        </div>
      </Card>
    </>
  )
}

/** The paper with its stickers. A roll shows the next rows fading out. */
function PaperPicture({ d }: { d: LabelDesign }) {
  const p = d.papers[d.paper], sheet = d.paper === 'sheet', use = paperUse(d)
  const rows = sheet ? p.down : 3
  const W = sheet ? A4.w : use.w + p.left, H = sheet ? A4.h : p.top + rows * d.heightMm + (rows - 1) * p.gapY
  const s = Math.min(168 / W, 200 / H)
  const cells = Array.from({ length: rows * p.across }, (_, i) => ({ c: i % p.across, r: Math.floor(i / p.across) }))
  return (
    <svg aria-hidden width={W * s} height={H * s} viewBox={`0 0 ${W} ${H}`} className="block overflow-hidden rounded-[4px] bg-white">
      <rect width={W} height={H} fill="#fff" stroke="#c4c4c4" strokeWidth={2 / s} />
      {cells.map(({ c, r }) => (
        <rect key={`${c}-${r}`} x={p.left + c * (d.widthMm + p.gapX)} y={p.top + r * (d.heightMm + p.gapY)} width={d.widthMm} height={d.heightMm} rx={2}
          fill="#261f8e" fillOpacity={sheet || r === 0 ? 0.14 : 0.04} stroke="#261f8e" strokeOpacity={sheet || r === 0 ? 0.6 : 0.25} strokeWidth={1 / s} />
      ))}
    </svg>
  )
}

// 18e · Label design: the one place that sets up barcode labels (Settings › Barcode labels, and both Print label pop-ups).
// Left: the label as it prints. Right: Details, Size and paper, Spacing. Nothing is kept until Save design.
// Keys: 1 2 3 tabs · Tab next detail · arrows move it (Shift: bigger steps) · + − size · [ ] width · A side · 0 puts it back · Space show / hide · Enter its settings
//       L layouts · R reset · F fit · P test print · Ctrl Z / Ctrl Y undo, redo · Ctrl S save.
import { useEffect, useRef, useState } from 'react'
import Button from '../../../components/ui/Button'
import Kbd from '../../../components/ui/Kbd'
import ModalShell from '../../../components/ui/ModalShell'
import PopupFooter from '../../../components/ui/PopupFooter'
import TabSwitcher from '../../../components/ui/TabSwitcher'
import { markDirty } from '../../../components/ui/discardGuard'
import { useSquareCrop } from '../../../components/ui/SquareCrop'
import { patchSettings, useSettingsState } from '../settingsState'
import DetailsTab from './DetailsTab'
import LabelCanvas from './LabelCanvas'
import LayoutsModal from './LayoutsModal'
import SizeTab from './SizeTab'
import SpacingTab from './SpacingTab'
import { defaultLabelDesign, itemStart, NO_WIDTH, sampleContent, SIDES, type LabelItemKey } from './labelData'
import { nudge, resize, useLabelDraft, widen, withItem } from './useLabelDraft'
import { useShop } from './useShop'

const TABS = ['details', 'size', 'spacing'] as const
const TAB_NAME = { details: 'Details', size: 'Size and paper', spacing: 'Spacing' }

export default function LabelDesignView({ onBack, onToast }: { onBack: () => void; onToast: (t: { title: string; detail?: string }) => void }) {
  const { labelDesign: saved } = useSettingsState()
  const content = sampleContent(useShop())
  const draft = useLabelDraft(saved)
  const { design: d, change, undo, redo } = draft
  const [tab, setTab] = useState<(typeof TABS)[number]>('details')
  const [picked, setPicked] = useState<LabelItemKey | null>(null)
  const [layouts, setLayouts] = useState(false)
  const [cropPopup, crop] = useSquareCrop()
  const file = useRef<HTMLInputElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const changed = d !== saved
  const size = `${d.widthMm} × ${d.heightMm} mm`

  useEffect(() => { if (changed) markDirty(body.current) }, [changed])

  const pick = (id: LabelItemKey | null) => { setPicked(id); if (id) setTab('details') }
  const save = () => {
    if (!changed) return
    patchSettings(p => ({ ...p, labelDesign: d }))
    onToast({ title: 'Label design saved', detail: `${size} · every label prints like this` })
    onBack()
  }
  const reset = () => { change(defaultLabelDesign); setPicked(null) }
  const resetItem = () => picked && change(x => withItem(x, picked, itemStart(x, picked)))
  const testPrint = () => onToast({ title: 'Test label sent to printer', detail: size })

  const onKey = (e: KeyboardEvent) => {
    if (layouts || cropPopup || document.querySelector('[data-discard-warning]')) return
    // the button that opened this sheet may still have focus behind it: that doesn't count
    const t = e.target instanceof HTMLElement && body.current?.closest('[aria-modal]')?.contains(e.target) ? e.target : null
    const use = (fn: () => void) => { e.preventDefault(); e.stopPropagation(); fn() }
    const typing = !!t?.closest('input, textarea')
    const key = e.key.toLowerCase()
    if (e.altKey) return
    if (e.ctrlKey || e.metaKey) {
      if (key === 's') use(save)
      else if (typing) return
      else if (key === 'z') use(e.shiftKey ? redo : undo)
      else if (key === 'y') use(redo)
      return
    }
    if (typing) return
    if (/^[123]$/.test(key)) return use(() => setTab(TABS[Number(key) - 1]))
    if (key === 'l') return use(() => setLayouts(true))
    if (key === 'r') return use(reset)
    if (key === 'p') return use(testPrint)
    if (key === 'f') { const fit = body.current?.querySelector<HTMLElement>('[data-fit]'); return fit ? use(() => fit.click()) : undefined }
    if (tab !== 'details') return
    // a focused stepper, switcher, toggle or drag handle keeps its own keys
    if (t?.closest('[data-stepper], [role=tab], [role=switch], [data-grip], [data-panel]') || (t?.closest('button') && !t.closest('[data-row-main]'))) return
    const shown = d.items.filter(i => i.visible)
    if (key === 'tab' && shown.length) {
      const at = shown.findIndex(i => i.id === picked), n = shown.length
      const next = shown[at < 0 ? (e.shiftKey ? n - 1 : 0) : (at + (e.shiftKey ? n - 1 : 1)) % n].id
      return use(() => { pick(next); body.current?.querySelector<HTMLElement>(`[data-row-id="${next}"] [data-row-main]`)?.focus({ preventScroll: true }) })
    }
    if (!picked) return
    const by = e.shiftKey ? 2 : 0.5
    const step = { arrowleft: [-by, 0], arrowright: [by, 0], arrowup: [0, -by], arrowdown: [0, by] }[key]
    if (step) use(() => change(x => nudge(x, picked, step[0], step[1]), `move-${picked}`))
    else if (key === '+' || key === '=') use(() => change(x => resize(x, picked, 5), `size-${picked}`))
    else if (key === '-' || key === '_') use(() => change(x => resize(x, picked, -5), `size-${picked}`))
    else if ((key === '[' || key === ']') && !NO_WIDTH.includes(picked)) use(() => change(x => widen(x, picked, key === ']' ? 5 : -5), `width-${picked}`))
    else if (key === 'a') use(() => change(x => withItem(x, picked, i => ({ align: SIDES[(SIDES.indexOf(i.align) + 1) % 3] }))))
    else if (key === '0') use(resetItem)
    else if (key === ' ') use(() => change(x => withItem(x, picked, i => ({ visible: !i.visible }))))
    else if (key === 'enter') use(() => body.current?.querySelector<HTMLElement>(`[data-row-id] [data-panel="${picked}"] :is(input, button, [tabindex="0"])`)?.focus())
  }
  const keyRef = useRef(onKey)
  keyRef.current = onKey
  useEffect(() => {
    const k = (e: KeyboardEvent) => keyRef.current(e)
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])

  return (
    <>
      <ModalShell fits width={1280} heightClass="h-[760px]" title="Label design" subtitle="Every barcode label you print looks like this" onClose={onBack}
        footer={
          <PopupFooter hints={tab === 'details' ? [{ k: 'Tab', label: 'Next detail' }, { k: ['←', '↑', '→', '↓'], label: 'Move' }, { k: ['+', '−'], label: 'Size' }, { k: ['[', ']'], label: 'Width' }, { k: 'A', label: 'Side' }, { k: 'Space', label: 'Show or hide' }] : [{ k: ['↑', '↓'], label: 'Change a number' }]}
            actions={<>
              <Button variant="secondary" keys="P" onClick={testPrint}>Test print</Button>
              <Button keys="Ctrl S" disabled={!changed} onClick={save}>Save design</Button>
            </>} />
        }>
        <div ref={body} className="flex min-h-0 w-full flex-1 gap-[24px]">
          <LabelCanvas draft={draft} content={content} selected={picked} onSelect={pick} onReset={reset} onResetItem={resetItem} onLayouts={() => setLayouts(true)} />
          <div className="flex h-full min-w-0 flex-1 flex-col gap-[16px]">
            <TabSwitcher tabs={TABS} value={tab} onChange={setTab} label={t => <span className="flex items-center gap-[8px]">{TAB_NAME[t]}<Kbd>{String(TABS.indexOf(t) + 1)}</Kbd></span>} />
            <div key={tab} className="flex min-h-0 flex-1 flex-col gap-[16px] overflow-y-auto slim-scrollbar edge-bar">
              {tab === 'details' && <DetailsTab draft={draft} content={content} selected={picked} onSelect={pick} onPickLogo={() => file.current?.click()} />}
              {tab === 'size' && <SizeTab draft={draft} />}
              {tab === 'spacing' && <SpacingTab draft={draft} />}
            </div>
          </div>
        </div>
      </ModalShell>
      <input ref={file} type="file" accept="image/*" hidden onChange={e => {
        crop(e.target.files, ([url]) => change(x => ({ ...withItem(x, 'logo', { visible: true }), logoSrc: 'own', ownLogo: url })), { note: 'The label logo is square' })
        e.target.value = ''
      }} />
      {cropPopup}
      {layouts && <LayoutsModal design={d} content={content} onApply={n => change(() => n)} onClose={() => setLayouts(false)} />}
    </>
  )
}

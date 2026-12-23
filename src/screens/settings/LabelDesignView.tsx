// 18e–18e12 · Label design studio (Figma 5347:121584, 5347:122884, 5351:130262, 5351:131118, 5351:131438, 5360:125163).
// Supports item chip selection, live canvas click selection, Add a detail modal, Start from a layout modal,
// Content/Label size switcher, Fit warning ("Fit for me"), D-pad 0.5mm positioning, and Arrow/Tab/Ctrl+S keys.
import { useEffect, useState } from 'react'
import { FrameBox, StagePortal } from '../../nav'
import Button from '../../components/ui/Button'
import ModalShell from '../../components/ui/ModalShell'
import Stepper from '../../components/ui/Stepper'
import CloseButton from '../../components/ui/CloseButton'
import Overlay from '../../components/ui/Overlay'
import PopupFooter from '../../components/ui/PopupFooter'
import Toggle from '../../components/ui/Toggle'
import { macKeys } from '../../components/platform'
import {
  LABEL_OPTS,
  makeDefaultLabelItems,
  patchSettings,
  useSettingsState,
  type LabelItemConfig,
  type LabelItemKey,
  type LabelLayoutId,
  type LabelOpts,
} from './settingsState'
import TabSwitcher from '../../components/ui/TabSwitcher'
import FilterChips from '../../components/ui/FilterChips'
import { TextField } from '../../components/ui/Field'
import DottedLine from '../../components/ui/DottedLine'

const A = {
  back: '/figma/st-9456c883e0e672ff.svg',
  refresh: '/figma/st-cefeb27d14a66a4a.svg',
  printer: '/figma/st-2299faf7332cb191.svg',
  alertCircle: '/figma/st-36bb292a11323b62.svg',
  plus: '/figma/st-93c3e027c92ee820.svg',
  plusSmall: '/figma/st-a62abd19228f57ad.svg',
  arrowUp: '/figma/st-9596db3aebff1e72.svg',
  arrowLeft: '/figma/st-e3470474dc934c93.svg',
  target: '/figma/st-fd45505e1ade35e8.svg',
  arrowRight: '/figma/st-c33244d49ab5bf57.svg',
  arrowDown: '/figma/st-936d0cbdd93da842.svg',
  logoOuter: '/figma/st-c2ea53cb5de3eef3.svg',
  logoInner: '/figma/st-a138659e8649f9de.svg',
  logoHat: '/figma/st-cab2e2e4658196c2.svg',
  detailClock: '/figma/st-70509f2f5db0f54e.svg',
  detailHourglass: '/figma/st-7f54a287fb3c4e28.svg',
  detailBox: '/figma/st-f7993afee54554dc.svg',
  detailLeaf: '/figma/st-0113ab261fc4fd01.svg',
  detailShield: '/figma/st-579c5485d83f2c36.svg',
  detailFile: '/figma/st-e3e651395d5720ec.svg',
  detailQr: '/figma/st-e3b683f0ae8b0988.svg',
  detailEdit: '/figma/st-d3595ed57541b1cb.svg',
  detailTick: '/figma/st-f1fafaebde26f23c.svg',
  layoutTick: '/figma/st-81049446bf172466.svg',
}

const BARS = [3, 1.5, 1.5, 4.5, 1.5, 3, 1.5, 1.5, 3, 4.5, 1.5, 1.5, 3, 1.5, 4.5, 1.5, 3, 1.5, 1.5, 3, 1.5, 4.5, 1.5, 1.5, 3, 1.5, 3, 1.5, 1.5, 4.5, 3, 1.5, 1.5, 3, 1.5, 4.5, 1.5, 1.5, 3, 1.5]

const SIZES: { w: number; h: number; label: string }[] = [
  { w: 38, h: 25, label: '38 × 25' },
  { w: 50, h: 25, label: '50 × 25' },
  { w: 50, h: 30, label: '50 × 30' },
  { w: 50, h: 38, label: '50 × 38' },
  { w: 100, h: 50, label: '100 × 50' },
]

export default function LabelDesignView({
  onBack,
  onToast,
}: {
  onBack: () => void
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const { labelDesign } = useSettingsState()
  const [addDetailOpen, setAddDetailOpen] = useState(false)
  const [layoutsOpen, setLayoutsOpen] = useState(false)
  const [customOpen, setCustomOpen] = useState(false)
  const [customW, setCustomW] = useState(String(labelDesign.widthMm))
  const [customH, setCustomH] = useState(String(labelDesign.heightMm))

  const selected = labelDesign.items.find(i => i.id === labelDesign.selectedId) ?? labelDesign.items[0]

  const updateItem = (id: LabelItemKey, fn: (item: LabelItemConfig) => LabelItemConfig) => {
    patchSettings(p => ({
      ...p,
      labelDesign: {
        ...p.labelDesign,
        saved: false,
        items: p.labelDesign.items.map(it => (it.id === id ? fn(it) : it)),
      },
    }))
  }

  const setSelected = (id: LabelItemKey) =>
    patchSettings(p => ({ ...p, labelDesign: { ...p.labelDesign, selectedId: id } }))

  // Overflow check so "Price is cut off" warning (18e3) appears realistically when items exceed compact height
  const visibleItems = labelDesign.items.filter(i => i.visible)
  const estimatedHeight =
    visibleItems.length * 24 +
    visibleItems.filter(i => i.textSize === 'Large').length * 8 +
    visibleItems.filter(i => i.id === 'address' && i.widthPct <= 75).length * 14
  const fits = labelDesign.heightMm >= 30 || estimatedHeight <= 210

  const fitForMe = () => {
    patchSettings(p => ({
      ...p,
      labelDesign: {
        ...p.labelDesign,
        saved: false,
        items: p.labelDesign.items.map(it => ({
          ...it,
          textSize: it.id === 'storeName' ? 'Medium' : 'Small',
          widthPct: 100,
          offsetXMm: 0,
          offsetYMm: 0,
        })),
      },
    }))
    onToast({ title: 'Fitted label items', detail: `${labelDesign.widthMm} × ${labelDesign.heightMm} mm · all details fit` })
  }

  const saveDesign = () => {
    patchSettings(p => ({ ...p, labelDesign: { ...p.labelDesign, saved: true } }))
    onToast({ title: 'Label design saved', detail: `${labelDesign.widthMm} × ${labelDesign.heightMm} mm · ${labelDesign.orientation}` })
  }

  const resetDesign = () => {
    patchSettings(p => ({
      ...p,
      labelDesign: {
        ...p.labelDesign,
        layout: 'classic',
        widthMm: 50,
        heightMm: 25,
        orientation: 'Portrait',
        selectedId: 'address',
        items: makeDefaultLabelItems(),
        saved: false,
      },
    }))
    onToast({ title: 'Label design reset', detail: 'Restored default 50 × 25 mm layout' })
  }

  const testPrint = () => onToast({ title: 'Test label sent to printer', detail: `${labelDesign.widthMm} × ${labelDesign.heightMm} mm · Demo Bakery sample` })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (addDetailOpen || layoutsOpen || customOpen || e.defaultPrevented) return
      // a focused − + stepper keeps its arrow keys; Tab still moves between controls there
      if ((e.target as HTMLElement | null)?.closest?.('[data-stepper]')) return
      if (e.altKey && !e.ctrlKey && (e.code === 'KeyR' || e.code === 'KeyP')) {
        e.preventDefault()
        if (e.code === 'KeyR') resetDesign()
        else testPrint()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveDesign()
      } else if (e.key === 'Tab') {
        e.preventDefault()
        const idx = labelDesign.items.findIndex(i => i.id === labelDesign.selectedId)
        const next = labelDesign.items[(idx + 1) % labelDesign.items.length]
        if (next) setSelected(next.id)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        updateItem(selected.id, it => ({ ...it, offsetXMm: Number((it.offsetXMm - 0.5).toFixed(1)) }))
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        updateItem(selected.id, it => ({ ...it, offsetXMm: Number((it.offsetXMm + 0.5).toFixed(1)) }))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        updateItem(selected.id, it => ({ ...it, offsetYMm: Number((it.offsetYMm - 0.5).toFixed(1)) }))
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        updateItem(selected.id, it => ({ ...it, offsetYMm: Number((it.offsetYMm + 0.5).toFixed(1)) }))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // item-specific options (mobile BC2b–BC2i)
  const o: LabelOpts = { ...LABEL_OPTS, ...selected.opts }
  const setOpt = (p: Partial<LabelOpts>) => updateItem(selected.id, it => ({ ...it, opts: { ...it.opts, ...p } }))
  const optsOf = (it: LabelItemConfig): LabelOpts => ({ ...LABEL_OPTS, ...it.opts })
  const sizes: LabelItemConfig['textSize'][] = ['Small', 'Medium', 'Large']
  const stepSize = (delta: -1 | 1) => {
    const i = sizes.indexOf(selected.textSize)
    const next = sizes[Math.max(0, Math.min(2, i + delta))]
    updateItem(selected.id, it => ({ ...it, textSize: next }))
  }

  const moveDesc =
    selected.offsetXMm === 0 && selected.offsetYMm === 0
      ? 'Centred'
      : [
          selected.offsetXMm !== 0
            ? `Moved ${Math.abs(selected.offsetXMm)} mm ${selected.offsetXMm < 0 ? 'left' : 'right'}`
            : '',
          selected.offsetYMm !== 0
            ? `${Math.abs(selected.offsetYMm)} mm ${selected.offsetYMm < 0 ? 'up' : 'down'}`
            : '',
        ]
          .filter(Boolean)
          .join(' · ')

  const isSideBySide = labelDesign.layout === 'side-by-side'
  const orderedForPreview = (() => {
    const items = [...labelDesign.items]
    if (labelDesign.layout === 'big-price') {
      const price = items.find(i => i.id === 'price')
      if (price) return [price, ...items.filter(i => i.id !== 'price')]
    }
    if (labelDesign.layout === 'name-first') {
      const prod = items.find(i => i.id === 'productName')
      if (prod) return [prod, ...items.filter(i => i.id !== 'productName')]
    }
    return items
  })()

  return (
    <ModalShell width={1280} heightClass="h-[760px]" maxHeightClass="max-h-full" title="Label design" subtitle="Pick an item on the right, then size or move it" onClose={onBack}
      headerRight={
        <div className="flex items-center gap-[8px] shrink-0">
          <Button size="md" variant="secondary" icon={A.refresh} onClick={resetDesign} keys="Alt R">Reset</Button>
          <Button size="md" variant="secondary" icon={A.printer} onClick={testPrint} keys="Alt P">
            Test print
          </Button>
          <Button size="md" onClick={saveDesign} keys="Ctrl S">Save design</Button>
        </div>
      }>
      {/* Main 2 Columns */}
      <div className="flex gap-[24px] items-start w-full flex-1 min-h-0">
        {/* Left: Interactive Sticker Canvas */}
        <div className="flex flex-col gap-[16px] w-[474px] shrink-0">
          <div className="bg-white border border-[#e4e4e4] rounded-[15px] p-[16px] flex flex-col gap-[12px] w-full">
            <div className="bg-[#f4f4f8] rounded-[12px] p-[28px] flex flex-col items-center justify-center w-full">
              <div
                className={`bg-white rounded-[6px] shadow-[0_3px_12px_rgba(26,26,51,0.08)] px-[14px] py-[12px] w-full max-w-[400px] min-h-[210px] overflow-hidden ${
                  isSideBySide ? 'grid grid-cols-[140px_1fr] gap-[12px] items-center' : 'flex flex-col gap-[2px] items-center justify-center'
                }`}
              >
                {orderedForPreview.map(it => {
                  if (!it.visible) return null
                  const isSel = it.id === selected.id
                  const wrapCls = `rounded-[4.5px] px-[6px] py-[2px] cursor-pointer transition-all ${
                    isSel
                      ? 'bg-[#261f8e0f] border-[1.5px] border-dashed border-[#261f8e]'
                      : 'border-[1.5px] border-transparent hover:border-[#261f8e]/30'
                  }`
                  const alignStyle = {
                    textAlign: it.align,
                    transform: `translate(${it.offsetXMm * 2.5}px, ${it.offsetYMm * 2.5}px)`,
                    width: it.widthPct < 100 ? `${it.widthPct}%` : undefined,
                  } as React.CSSProperties

                  const fontScale = it.textSize === 'Large' ? 1.15 : it.textSize === 'Small' ? 0.85 : 1

                  if (it.id === 'logo') {
                    const sizePx = Math.round(33 * fontScale)
                    return (
                      <div key={it.id} onClick={() => setSelected(it.id)} style={alignStyle} className={wrapCls}>
                        <div className="relative mx-auto" style={{ width: sizePx, height: sizePx }}>
                          <img alt="" src={A.logoOuter} className="size-full" />
                          <img alt="" src={A.logoInner} className="absolute inset-[8.3%]" />
                          <img alt="" src={A.logoHat} className="absolute left-[31%] top-[21%] w-[38%] h-[25%]" />
                          <span className="absolute inset-x-0 bottom-[22%] text-center font-semibold text-[4.8px] text-white tracking-[0.3px]">
                            DEMO
                          </span>
                          <span className="absolute inset-x-0 bottom-[8%] text-center font-medium text-[3.4px] text-white">
                            BAKERY
                          </span>
                        </div>
                      </div>
                    )
                  }

                  if (it.id === 'barcode') {
                    return (
                      <div
                        key={it.id}
                        onClick={() => setSelected(it.id)}
                        style={alignStyle}
                        className={`${wrapCls} flex flex-col items-center`}
                      >
                        <div className="flex items-start justify-center" style={{ height: Math.round(34 * fontScale) }}>
                          {BARS.map((w, i) => (
                            <div
                              key={i}
                              className={i % 2 === 0 ? 'bg-[#111] h-full' : 'h-full'}
                              style={{ width: w * 0.9 }}
                            />
                          ))}
                        </div>
                        {optsOf(it).showNumber && <p className="text-[9px] text-[#111] tracking-[0.5px] mt-[2px]">{it.sampleText}</p>}
                      </div>
                    )
                  }

                  if (it.id === 'price') {
                    return (
                      <div
                        key={it.id}
                        onClick={() => setSelected(it.id)}
                        style={alignStyle}
                        className={`${wrapCls} flex flex-wrap items-center justify-center gap-x-[8px] text-[#111]`}
                      >
                        {optsOf(it).showMrp && <span style={{ fontSize: 10.5 * fontScale }}>MRP ₹135</span>}
                        {optsOf(it).showSelling && (
                        <span
                          className="font-semibold"
                          style={{
                            fontSize: (labelDesign.layout === 'big-price' ? 20 : 15) * fontScale,
                          }}
                        >
                          ₹120
                        </span>
                        )}
                        {optsOf(it).savings && <span className="font-medium" style={{ fontSize: 9 * fontScale }}>Save ₹15</span>}
                        {optsOf(it).inclTax && optsOf(it).showMrp && <span className="w-full text-center" style={{ fontSize: 7 * fontScale }}>Incl. of all taxes</span>}
                      </div>
                    )
                  }

                  const baseSize =
                    it.id === 'storeName'
                      ? 17
                      : it.id === 'productName'
                        ? labelDesign.layout === 'name-first'
                          ? 16
                          : 13
                        : it.id === 'address'
                          ? 11
                          : 10.5

                  return (
                    <div key={it.id} onClick={() => setSelected(it.id)} style={alignStyle} className={wrapCls}>
                      <p
                        className={`${it.id === 'storeName' ? (optsOf(it).bold ? 'font-bold' : 'font-normal') : it.id === 'productName' ? 'font-medium' : 'font-normal'} text-[#111] leading-[1.25] overflow-hidden`}
                        style={{ fontSize: baseSize * fontScale, ...(it.id === 'productName' ? { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: optsOf(it).maxLines === '1 line' ? 1 : 2 } : {}) }}
                      >
                        {previewText(it, optsOf(it))}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            {!fits && (
              <div className="bg-[#fff5e6] rounded-[12px] pl-[12px] pr-[10px] py-[10px] flex items-center gap-[10px] w-full">
                <img alt="" src={A.alertCircle} className="size-[20px] shrink-0" />
                <div className="flex flex-1 flex-col gap-[2px] min-w-0">
                  <p className="font-medium text-[13px] text-[#8a4b0a]">Price is cut off</p>
                  <p className="text-[12px] text-[#9a6a2e]">Shrink something, or let Sell fit it</p>
                </div>
                <button
                  type="button"
                  onClick={fitForMe}
                  className="bg-white border border-[#f1d3a6] rounded-[999px] px-[12px] py-[7px] font-medium text-[13px] text-[#261f8e] shrink-0 cursor-pointer hover:bg-[#fafafe]"
                >
                  Fit for me
                </button>
              </div>
            )}

            <div className="h-px w-full bg-[#e4e4e4]" />
            <div className="flex items-center justify-between text-[12px]">
              <p className="text-[#7a7a85]">
                {labelDesign.widthMm} × {labelDesign.heightMm} mm · {labelDesign.orientation}
              </p>
              <button
                type="button"
                onClick={() => setLayoutsOpen(true)}
                className="font-medium text-[#261f8e] hover:underline cursor-pointer"
              >
                Layouts
              </button>
            </div>
          </div>

          <p className="text-[12px] text-[#7a7a85] leading-[1.4]">
            Keyboard: arrow keys move the picked item · Tab picks the next item · click a − + control, then ← → changes it · {macKeys('Ctrl')} + S saves. You can also click an item on the label.
          </p>
        </div>

        {/* Right: Content / Label Size Controls (scrolls independently so sheet height stays fixed) */}
        <div className="flex flex-1 flex-col gap-[24px] min-w-0 h-full overflow-y-auto slim-scrollbar edge-bar">
          <TabSwitcher tabs={['content', 'size'] as const} value={labelDesign.activeTab} label={t => (t === 'content' ? 'Content' : 'Label size')}
            onChange={t => patchSettings(p => ({ ...p, labelDesign: { ...p.labelDesign, activeTab: t } }))} />

          {labelDesign.activeTab === 'content' ? (
            <>
              <div className="flex flex-col gap-[8px] w-full">
                <div className="flex items-center justify-between w-full">
                  <p className="font-medium text-[14px] text-black">Pick what to change</p>
                  <p className="text-[12px] text-[#7a7a85]">Tap one to change it</p>
                </div>
                <FilterChips wrap value={selected.id} onChange={setSelected}
                  options={labelDesign.items.map(item => ({ id: item.id, label: item.visible ? item.label : `${item.label} (hidden)` }))}
                  after={
                    <button type="button" onClick={() => setAddDetailOpen(true)}
                      className="press flex items-center gap-[4px] rounded-[15px] border border-dashed border-[#261f8e] px-[16px] py-[8px] text-[12px] font-medium leading-[1.1] text-[#261f8e] hover:bg-[rgba(38,31,142,0.05)]">
                      <img alt="" src={A.plus} className="size-[14px]" />
                      Add detail
                    </button>
                  } />
              </div>

              <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] pt-[16px] flex flex-col w-full">
                <div className="flex items-center justify-between pb-[16px] border-b border-[#e4e4e4]/80">
                  <div>
                    <p className="font-medium text-[16px] text-black">{selected.label}</p>
                    <p className="text-[12px] text-[#7a7a85]">{!selected.visible ? 'Not on the label' : moveDesc !== 'Centred' ? moveDesc : ITEM_NOTE[selected.id] ?? moveDesc}</p>
                  </div>
                  <div className="flex items-center gap-[8px]">
                    <span className="text-[14px] text-[#646464]">Show</span>
                    <Toggle
                      on={selected.visible}
                      onChange={v => updateItem(selected.id, it => ({ ...it, visible: v }))}
                    />
                  </div>
                </div>

                {!selected.visible ? (
                  <div className="py-[24px] flex flex-col items-center gap-[8px] text-center">
                    <p className="font-medium text-[14px] text-[#646464]">{selected.label} is hidden</p>
                    <p className="text-[12px] text-[#7a7a85]">Turn on Show to print it. Then you can size and move it here.</p>
                  </div>
                ) : (
                  <>
                    {selected.id === 'logo' && (<>
                      <OptRow title="Logo image" sub="Where the label logo comes from">
                        <TabSwitcher tabs={['Same as bill', 'Own logo'] as const} value={o.logoSrc} onChange={v => setOpt({ logoSrc: v })} className="w-[240px]" />
                      </OptRow>
                      {o.logoSrc === 'Own logo' && (
                        <OptRow title="Bakery logo.png" sub="Prints in black and white">
                          <button type="button" onClick={() => onToast({ title: 'Pick a logo', detail: 'It is cropped square first' })} className="font-medium text-[14px] text-[#261f8e] hover:underline">Change</button>
                        </OptRow>
                      )}
                    </>)}
                    {selected.id === 'storeName' && (
                      <div className="flex flex-col gap-[8px] py-[16px] border-b border-[#e4e4e4]/80">
                        <div className="flex items-center justify-between"><span className="font-medium text-[14px] text-black">Name on sticker</span><span className="text-[12px] text-[#7a7a85]">{(o.shortName || selected.sampleText).length} / 24</span></div>
                        <TextField value={o.shortName} placeholder={selected.sampleText} onChange={v => setOpt({ shortName: v.slice(0, 24) })} />
                        <p className="text-[12px] text-[#7a7a85]">A short name prints bigger. Bills keep the full name.</p>
                      </div>
                    )}
                    {selected.id === 'price' && (<>
                      <div className="flex flex-col gap-[8px] py-[16px] border-b border-[#e4e4e4]/80">
                        <div><p className="font-medium text-[14px] text-black">Prices to show</p><p className="text-[12px] text-[#7a7a85]">Turn off both and price is hidden</p></div>
                        <div className="flex items-center justify-between"><span className="text-[14px] text-black">Selling price <span className="text-[#7a7a85]">₹120</span></span><Toggle on={o.showSelling} onChange={v => setOpt({ showSelling: v })} /></div>
                        <div className="flex items-center justify-between"><span className="text-[14px] text-black">MRP <span className="text-[#7a7a85]">₹135</span></span><Toggle on={o.showMrp} onChange={v => setOpt({ showMrp: v })} /></div>
                      </div>
                      <OptRow title="Incl. of all taxes" sub="Prints under MRP · needed on packed goods"><Toggle on={o.inclTax} onChange={v => setOpt({ inclTax: v })} /></OptRow>
                      <OptRow title="Show savings" sub={'Adds "Save ₹15" when MRP is higher'}><Toggle on={o.savings} onChange={v => setOpt({ savings: v })} /></OptRow>
                    </>)}
                    {selected.id === 'bestBefore' && (<>
                      <OptRow title="Words before the date">
                        <TabSwitcher tabs={['Best before', 'Use by', 'Expiry'] as const} value={o.words} onChange={v => setOpt({ words: v })} className="w-[280px]" />
                      </OptRow>
                      <OptRow title="Date" sub="After packing · per product too">
                        <Stepper value={`${o.days} ${o.days === 1 ? 'day' : 'days'}`} onMinus={() => setOpt({ days: Math.max(1, o.days - 1) })} onPlus={() => setOpt({ days: Math.min(365, o.days + 1) })} />
                      </OptRow>
                      <OptRow title="Date style">
                        <TabSwitcher tabs={['20 Dec 26', '20/12/26'] as const} value={o.dateStyle} onChange={v => setOpt({ dateStyle: v })} className="w-[200px]" />
                      </OptRow>
                    </>)}
                    <div className="flex items-center justify-between py-[16px] border-b border-[#e4e4e4]/80">
                      <span className="font-medium text-[14px] text-black">{selected.id === 'logo' ? 'Size' : selected.id === 'barcode' ? 'Bar height' : 'Text size'}</span>
                      <Stepper
                        value={selected.textSize}
                        onMinus={() => stepSize(-1)}
                        onPlus={() => stepSize(1)}
                      />
                    </div>

                    {selected.id === 'storeName' && (
                      <OptRow title="Thick letters" sub="Easier to read on thermal paper"><Toggle on={o.bold} onChange={v => setOpt({ bold: v })} /></OptRow>
                    )}
                    {!NO_WIDTH.includes(selected.id) && (
                    <div className="flex items-center justify-between py-[16px] border-b border-[#e4e4e4]/80">
                      <div>
                        <p className="font-medium text-[14px] text-black">Width</p>
                        <p className="text-[12px] text-[#7a7a85]">{selected.id === 'productName' ? 'Long names wrap' : selected.id === 'barcode' ? 'Too thin may not scan' : 'Long text wraps'}</p>
                      </div>
                      <Stepper
                        value={`${selected.widthPct}%`}
                        onMinus={() =>
                          updateItem(selected.id, it => ({ ...it, widthPct: Math.max(40, it.widthPct - 5) }))
                        }
                        onPlus={() =>
                          updateItem(selected.id, it => ({ ...it, widthPct: Math.min(100, it.widthPct + 5) }))
                        }
                      />
                    </div>

                    )}
                    {selected.id === 'productName' && (<>
                      <OptRow title="Max lines" sub="Then cuts with …">
                        <TabSwitcher tabs={['1 line', '2 lines'] as const} value={o.maxLines} onChange={v => setOpt({ maxLines: v })} className="w-[200px]" />
                      </OptRow>
                      <OptRow title="Add variant" sub="e.g. T-shirt · M / Black"><Toggle on={o.variant} onChange={v => setOpt({ variant: v })} /></OptRow>
                    </>)}
                    {selected.id === 'barcode' && (
                      <OptRow title="Number under bars"><Toggle on={o.showNumber} onChange={v => setOpt({ showNumber: v })} /></OptRow>
                    )}
                    {!NO_ALIGN.includes(selected.id) && (
                    <div className="flex items-center justify-between py-[16px] border-b border-[#e4e4e4]/80">
                      <span className="font-medium text-[14px] text-black">Align</span>
                      <TabSwitcher tabs={['left', 'center', 'right'] as const} value={selected.align} className="w-[172px]"
                        onChange={al => updateItem(selected.id, it => ({ ...it, align: al }))}
                        label={al => (
                          <span aria-label={`Align ${al}`} className={`flex flex-col gap-[4px] ${al === 'left' ? 'items-start' : al === 'right' ? 'items-end' : 'items-center'}`}>
                            {[16, 8, 16].map((w, i) => <span key={i} className="block h-[2px] rounded-[1px] bg-current" style={{ width: w }} />)}
                          </span>
                        )} />
                    </div>

                    )}
                    <div className="flex items-center justify-between py-[16px]">
                      <div>
                        <p className="font-medium text-[14px] text-black">Position</p>
                        <p className="text-[12px] text-[#7a7a85]">Each tap moves 0.5 mm</p>
                        <p className="text-[12px] text-[#7a7a85]">Middle button centres it</p>
                      </div>
                      <div className="grid shrink-0 grid-cols-[repeat(3,44px)] grid-rows-[repeat(3,44px)] gap-[4px]">
                        <PadBtn
                          cls="col-start-2 row-start-1 bg-white border border-[#e4e4e4]"
                          icon={A.arrowUp}
                          iconCls="rotate-180"
                          label="Move up"
                          onClick={() =>
                            updateItem(selected.id, it => ({ ...it, offsetYMm: Number((it.offsetYMm - 0.5).toFixed(1)) }))
                          }
                        />
                        <PadBtn
                          cls="col-start-1 row-start-2 bg-white border border-[#e4e4e4]"
                          icon={A.arrowLeft}
                          label="Move left"
                          onClick={() =>
                            updateItem(selected.id, it => ({ ...it, offsetXMm: Number((it.offsetXMm - 0.5).toFixed(1)) }))
                          }
                        />
                        <PadBtn
                          cls="col-start-2 row-start-2 bg-[#e7e6f1]"
                          icon={A.target}
                          label="Centre item"
                          onClick={() => updateItem(selected.id, it => ({ ...it, offsetXMm: 0, offsetYMm: 0 }))}
                        />
                        <PadBtn
                          cls="col-start-3 row-start-2 bg-white border border-[#e4e4e4]"
                          icon={A.arrowRight}
                          label="Move right"
                          onClick={() =>
                            updateItem(selected.id, it => ({ ...it, offsetXMm: Number((it.offsetXMm + 0.5).toFixed(1)) }))
                          }
                        />
                        <PadBtn
                          cls="col-start-2 row-start-3 bg-white border border-[#e4e4e4]"
                          icon={A.arrowDown}
                          label="Move down"
                          onClick={() =>
                            updateItem(selected.id, it => ({ ...it, offsetYMm: Number((it.offsetYMm + 0.5).toFixed(1)) }))
                          }
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            /* 18e12 · Label size tab */
            <div className="flex flex-col gap-[16px] w-full">
              <div className="bg-white border border-[#e4e4e4] rounded-[15px] p-[16px] flex flex-col gap-[14px]">
                <div>
                  <p className="font-medium text-[16px] text-black">Sticker size</p>
                  <p className="text-[12px] text-[#7a7a85]">Match the size printed on your label roll (width × height)</p>
                </div>
                <div className="grid grid-cols-3 gap-[10px]">
                  {SIZES.map(sz => {
                    const active = labelDesign.widthMm === sz.w && labelDesign.heightMm === sz.h
                    return (
                      <button
                        key={sz.label}
                        type="button"
                        onClick={() =>
                          patchSettings(p => ({
                            ...p,
                            labelDesign: { ...p.labelDesign, widthMm: sz.w, heightMm: sz.h, saved: false },
                          }))
                        }
                        className={`rounded-[14px] py-[12px] px-[10px] border flex flex-col items-center justify-center cursor-pointer transition-colors ${
                          active ? 'border-[#261f8e] bg-[#fafaff] text-[#261f8e]' : 'border-[#e4e4e4] bg-white text-[#111]'
                        }`}
                      >
                        <span className="font-semibold text-[16px]">{sz.label}</span>
                        <span className="text-[12px] text-[#7a7a85]">mm</span>
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    onClick={() => setCustomOpen(true)}
                    className="rounded-[14px] py-[12px] px-[10px] border border-[#e4e4e4] bg-white flex flex-col items-center justify-center cursor-pointer hover:border-[#261f8e]/50"
                  >
                    <span className="font-semibold text-[16px] text-[#111]">Custom</span>
                    <span className="text-[12px] text-[#7a7a85]">Enter size</span>
                  </button>
                </div>
              </div>

              <div className="bg-white border border-[#e4e4e4] rounded-[15px] p-[16px] flex flex-col gap-[12px]">
                <p className="font-medium text-[16px] text-black">Label roll</p>
                <DottedLine />
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[14px] text-[#111]">Orientation</span>
                  <div className="bg-[#e7e6f1] flex gap-[4px] p-[4px] rounded-[999px]">
                    {(['Portrait', 'Landscape'] as const).map(ori => {
                      const on = labelDesign.orientation === ori
                      return (
                        <button
                          key={ori}
                          type="button"
                          onClick={() =>
                            patchSettings(p => ({
                              ...p,
                              labelDesign: { ...p.labelDesign, orientation: ori, saved: false },
                            }))
                          }
                          className={`px-[16px] py-[8px] rounded-[999px] text-[13px] cursor-pointer ${
                            on ? 'bg-white font-semibold text-[#261f8e]' : 'font-medium text-[#7a7a85]'
                          }`}
                        >
                          {ori}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 18e10 · Add a detail modal */}
      {addDetailOpen && <AddDetailModal onClose={() => setAddDetailOpen(false)} onToast={onToast} />}

      {/* 18e11 · Start from a layout modal */}
      {layoutsOpen && <LayoutsModal onClose={() => setLayoutsOpen(false)} onToast={onToast} />}

      {/* Custom size pop-up */}
      {customOpen && (
        <StagePortal>
          <Overlay onClick={() => setCustomOpen(false)} />
          <FrameBox className="flex items-center justify-center">
            <div className="relative z-10 w-[400px] bg-white rounded-[24px] p-[24px] flex flex-col gap-[16px] shadow-[0_24px_60px_rgba(0,0,0,0.2)] pop-in">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-[18px] text-black">Custom sticker size</h3>
              <CloseButton onClick={() => setCustomOpen(false)} />
            </div>
            <div className="flex gap-[12px]">
              <label className="flex-1 flex flex-col gap-[4px]">
                <span className="text-[12px] text-[#646464]">Width (mm)</span>
                <input
                  value={customW}
                  onChange={e => setCustomW(e.target.value.replace(/\D/g, '').slice(0, 3))}
                  className="h-[44px] rounded-[14px] border-2 border-[#c4c4c4] bg-white px-[16px] text-[16px] leading-[1.2] outline-none focus:border-[#261f8e]"
                />
              </label>
              <label className="flex-1 flex flex-col gap-[4px]">
                <span className="text-[12px] text-[#646464]">Height (mm)</span>
                <input
                  value={customH}
                  onChange={e => setCustomH(e.target.value.replace(/\D/g, '').slice(0, 3))}
                  className="h-[44px] rounded-[14px] border-2 border-[#c4c4c4] bg-white px-[16px] text-[16px] leading-[1.2] outline-none focus:border-[#261f8e]"
                />
              </label>
            </div>
            <div className="flex justify-end gap-[8px]">
              <Button variant="secondary" size="md" onClick={() => setCustomOpen(false)}>
                Cancel
              </Button>
              <Button
                size="md"
                onClick={() => {
                  const w = Math.max(20, Math.min(150, Number(customW) || 50))
                  const h = Math.max(15, Math.min(120, Number(customH) || 25))
                  patchSettings(p => ({ ...p, labelDesign: { ...p.labelDesign, widthMm: w, heightMm: h, saved: false } }))
                  setCustomOpen(false)
                }}
              >
                Apply size
              </Button>
            </div>
            </div>
          </FrameBox>
        </StagePortal>
      )}
    </ModalShell>
  )
}

function PadBtn({
  cls,
  icon,
  iconCls = '',
  label,
  onClick,
}: {
  cls: string
  icon: string
  iconCls?: string
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`press rounded-[999px] size-[44px] flex items-center justify-center cursor-pointer ${cls}`}
    >
      <img alt="" src={icon} className={`size-[20px] ${iconCls}`} />
    </button>
  )
}

/* ---------------- 18e10 · Add a detail pop-up ---------------- */
const DETAIL_OPTIONS: {
  group: string
  items: { id: LabelItemKey; chipLabel: string; title: string; sample: string; icon: string }[]
}[] = [
  {
    group: 'Dates',
    items: [
      { id: 'packedOn', chipLabel: 'Packed on', title: 'Packed on', sample: 'Pkd 17 Dec 26', icon: A.detailClock },
      { id: 'bestBefore', chipLabel: 'Best before', title: 'Best before / Expiry', sample: 'Best before 20 Dec 26', icon: A.detailHourglass },
    ],
  },
  {
    group: 'For packed goods',
    items: [
      { id: 'netQty', chipLabel: 'Net quantity', title: 'Net quantity', sample: 'Net wt 1 kg', icon: A.detailBox },
      { id: 'vegMark', chipLabel: 'Veg mark', title: 'Veg / Non-veg mark', sample: 'Veg · 100% Vegetarian', icon: A.detailLeaf },
      { id: 'fssai', chipLabel: 'FSSAI', title: 'FSSAI licence no.', sample: 'FSSAI 11224333000123', icon: A.detailShield },
    ],
  },
  {
    group: 'Other',
    items: [
      { id: 'batchNo', chipLabel: 'Batch no.', title: 'Batch no.', sample: 'Batch B-0412', icon: A.detailFile },
      { id: 'productCode', chipLabel: 'Product code', title: 'Product code', sample: 'AB-102', icon: A.detailQr },
      { id: 'customText', chipLabel: 'Custom text', title: 'Your own text', sample: 'No exchange · Thank you', icon: A.detailEdit },
    ],
  },
]

function AddDetailModal({
  onClose,
  onToast,
}: {
  onClose: () => void
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const { labelDesign } = useSettingsState()

  const toggleDetail = (opt: { id: LabelItemKey; chipLabel: string; sample: string }) => {
    const exists = labelDesign.items.some(i => i.id === opt.id)
    if (exists) {
      patchSettings(p => ({
        ...p,
        labelDesign: {
          ...p.labelDesign,
          selectedId: opt.id,
          items: p.labelDesign.items.map(i => (i.id === opt.id ? { ...i, visible: true } : i)),
        },
      }))
      return
    }
    patchSettings(p => ({
      ...p,
      labelDesign: {
        ...p.labelDesign,
        saved: false,
        selectedId: opt.id,
        items: [
          ...p.labelDesign.items,
          {
            id: opt.id,
            label: opt.chipLabel,
            sampleText: opt.sample,
            visible: true,
            textSize: 'Small',
            widthPct: 100,
            align: 'center',
            offsetXMm: 0,
            offsetYMm: 0,
          },
        ],
      },
    }))
    onToast({ title: `${opt.chipLabel} added to label`, detail: opt.sample })
  }

  return (
    <StagePortal>
      <Overlay onClick={onClose} />
      <FrameBox className="flex items-center justify-center">
        <div className="relative z-10 w-[540px] bg-white rounded-[28px] p-[24px] flex flex-col gap-[16px] shadow-[0_24px_60px_rgba(0,0,0,0.2)] pop-in">
        <div className="flex items-start justify-between gap-[8px]">
          <div>
            <h3 className="font-medium text-[20px] text-black tracking-[-0.4px]">Add a detail</h3>
            <p className="text-[12px] text-[#777]">It prints on every sticker. You can size, move or remove it like any other item.</p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <div className="flex flex-col gap-[14px] max-h-[62vh] overflow-y-auto slim-scrollbar edge-bar">
          {DETAIL_OPTIONS.map(grp => (
            <div key={grp.group} className="flex flex-col gap-[6px]">
              <p className="text-[12px] font-medium text-[#7a7a85]">{grp.group}</p>
              <div className="divide-y divide-dashed divide-[#e4e4e4] border-y border-dashed border-[#e4e4e4]">
                {grp.items.map(opt => {
                  const added = labelDesign.items.some(i => i.id === opt.id && i.visible)
                  return (
                    <div key={opt.id} className="flex items-center gap-[12px] py-[10px]">
                      <img alt="" src={opt.icon} className="size-[20px] shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-[14px] text-black">{opt.title}</p>
                        <p className="text-[12px] text-[#8a8989]">{opt.sample}</p>
                      </div>
                      {added ? (
                        <span className="flex items-center gap-[4px] font-medium text-[13px] text-[#261f8e] px-[10px]">
                          <img alt="" src={A.detailTick} className="size-[14px]" />
                          Added
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleDetail(opt)}
                          className="border border-[#261f8e] rounded-[999px] px-[14px] py-[5px] font-medium text-[13px] text-[#261f8e] hover:bg-[#efeefc] cursor-pointer"
                        >
                          Add
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-[4px]">
          <Button variant="secondary" size="md" onClick={onClose}>
            Done
          </Button>
        </div>
        </div>
      </FrameBox>
    </StagePortal>
  )
}

/* ---------------- 18e11 · Start from a layout modal ---------------- */
const LAYOUT_PRESETS: { id: LabelLayoutId; title: string; desc: string }[] = [
  { id: 'classic', title: 'Classic', desc: 'Everything stacked in the middle' },
  { id: 'side-by-side', title: 'Side by side', desc: 'Barcode left, name and price right' },
  { id: 'big-price', title: 'Big price', desc: 'Price first, easy to spot on shelves' },
  { id: 'name-first', title: 'Name first', desc: 'Big product name on top, barcode below' },
]

function LayoutsModal({
  onClose,
  onToast,
}: {
  onClose: () => void
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const { labelDesign } = useSettingsState()
  const [picked, setPicked] = useState<LabelLayoutId>(labelDesign.layout)

  const apply = () => {
    patchSettings(p => ({
      ...p,
      labelDesign: { ...p.labelDesign, layout: picked, saved: false },
    }))
    onToast({ title: 'Layout applied', detail: LAYOUT_PRESETS.find(x => x.id === picked)?.title })
    onClose()
  }

  return (
    <StagePortal>
      <Overlay onClick={onClose} />
      <FrameBox className="flex items-center justify-center">
        <div className="relative z-10 w-[820px] bg-white rounded-[28px] p-[24px] flex flex-col gap-[24px] shadow-[0_24px_60px_rgba(0,0,0,0.2)] pop-in">
        <div className="flex items-start justify-between gap-[8px]">
          <div>
            <h3 className="font-medium text-[20px] text-black tracking-[-0.4px]">Start from a layout</h3>
            <p className="text-[12px] text-[#777]">Your items and their settings stay. Only their places change.</p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <div className="grid grid-cols-4 gap-[12px]">
          {LAYOUT_PRESETS.map(p => {
            const on = picked === p.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPicked(p.id)}
                className={`rounded-[15px] p-[12px] border flex flex-col gap-[10px] text-left cursor-pointer transition-colors ${
                  on ? 'border-[1.5px] border-[#261f8e] bg-[#fafaff]' : 'border-[#e4e4e4] bg-white hover:border-[#b8b8c4]'
                }`}
              >
                <div className="bg-[#f4f4f8] rounded-[10px] h-[96px] w-full flex items-center justify-center p-[12px]">
                  <div className="bg-white rounded-[6px] w-full h-full flex flex-col items-center justify-center gap-[4px] p-[6px]">
                    {p.id === 'side-by-side' ? (
                      <div className="flex items-center gap-[8px] w-full justify-center">
                        <div className="flex gap-[1px] h-[22px]">
                          {BARS.slice(0, 14).map((w, i) => (
                            <span key={i} className={i % 2 === 0 ? 'bg-[#111] h-full' : 'h-full'} style={{ width: w * 0.5 }} />
                          ))}
                        </div>
                        <div className="flex flex-col gap-[3px]">
                          <span className="h-[3px] w-[26px] bg-[#111]" />
                          <span className="h-[2px] w-[20px] bg-[#7a7a85]" />
                          <span className="h-[5px] w-[18px] bg-[#111]" />
                        </div>
                      </div>
                    ) : p.id === 'big-price' ? (
                      <>
                        <span className="h-[8px] w-[36px] bg-[#111]" />
                        <span className="h-[2px] w-[42px] bg-[#111]" />
                        <div className="flex gap-[1px] h-[18px]">
                          {BARS.slice(0, 16).map((w, i) => (
                            <span key={i} className={i % 2 === 0 ? 'bg-[#111] h-full' : 'h-full'} style={{ width: w * 0.5 }} />
                          ))}
                        </div>
                      </>
                    ) : p.id === 'name-first' ? (
                      <>
                        <span className="h-[4px] w-[52px] bg-[#111]" />
                        <span className="h-[3px] w-[38px] bg-[#555]" />
                        <div className="flex gap-[1px] h-[18px]">
                          {BARS.slice(0, 16).map((w, i) => (
                            <span key={i} className={i % 2 === 0 ? 'bg-[#111] h-full' : 'h-full'} style={{ width: w * 0.5 }} />
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <span className="h-[3px] w-[44px] bg-[#111]" />
                        <span className="h-[2px] w-[54px] bg-[#8a8989]" />
                        <div className="flex gap-[1px] h-[20px]">
                          {BARS.slice(0, 18).map((w, i) => (
                            <span key={i} className={i % 2 === 0 ? 'bg-[#111] h-full' : 'h-full'} style={{ width: w * 0.5 }} />
                          ))}
                        </div>
                        <span className="h-[4px] w-[24px] bg-[#111]" />
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-[6px]">
                  <span className="font-medium text-[15px] text-black">{p.title}</span>
                  {on && <img alt="Selected" src={A.layoutTick} className="size-[18px]" />}
                </div>
                <p className="text-[12px] text-[#7a7a85] leading-[1.3]">{p.desc}</p>
              </button>
            )
          })}
        </div>

        <PopupFooter
          divider={false}
          hints={[]}
          actions={
            <>
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" onClick={apply}>
                Use this layout
              </Button>
            </>
          }
        />
        </div>
      </FrameBox>
    </StagePortal>
  )
}

/** Header note per item when it sits in its place (mobile BC2b–BC2i). */
const ITEM_NOTE: Partial<Record<LabelItemKey, string>> = {
  logo: 'Your own logo',
  storeName: 'Same on every sticker',
  productName: 'Changes with each product',
  barcode: 'In the middle',
  price: 'Selling price and MRP',
  bestBefore: 'Added detail · date changes per product',
}
const NO_WIDTH: LabelItemKey[] = ['logo', 'storeName', 'price', 'bestBefore']
const NO_ALIGN: LabelItemKey[] = ['barcode', 'bestBefore']

/** Sample text on the preview sticker, after the item's options. */
function previewText(it: LabelItemConfig, o: LabelOpts) {
  if (it.id === 'storeName') return o.shortName || it.sampleText
  if (it.id === 'productName') return o.variant ? `${it.sampleText} · M / Black` : it.sampleText
  if (it.id === 'bestBefore') {
    const d = new Date(2026, 11, 17 + o.days)
    const date = o.dateStyle === '20/12/26'
      ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(2)}`
      : `${d.getDate()} ${d.toLocaleString('en-IN', { month: 'short' })} ${String(d.getFullYear()).slice(2)}`
    return `${o.words} ${date}`
  }
  return it.sampleText
}

/** One settings row in the item panel: title / note on the left, control on the right. */
function OptRow({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-[16px] py-[16px] border-b border-[#e4e4e4]/80">
      <div className="min-w-0">
        <p className="font-medium text-[14px] text-black">{title}</p>
        {sub && <p className="text-[12px] text-[#7a7a85]">{sub}</p>}
      </div>
      {children}
    </div>
  )
}

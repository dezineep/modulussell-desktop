// 3e Barcodes for N variants (x420 y180 w600) and 3f conflict state.
import { useMemo, useState } from 'react'
import { EXISTING_BARCODE_COLLISION, type DraftVariant } from '../addProductState'
import { ic } from './assets'
import { DottedLine, PopBtn, Thumb, ValueChips, VarPopup } from './bits'

type Mode = 'generate' | 'scan'
const OPTIONS: { id: Mode; title: string; desc: string }[] = [
  { id: 'generate', title: 'Generate barcodes', desc: 'We make a new barcode for each variant. Just print it and stick it on.' },
  { id: 'scan', title: 'Scan barcodes on the tags', desc: 'Scan the code already printed on each item' },
]

function Radio({ on }: { on: boolean }) {
  return on
    ? <span className="check-in flex h-[22px] w-[24px] shrink-0 items-center justify-center"><img alt="" src={ic.radioOn} className="block size-[18px]" /></span>
    : <span className="h-[22px] w-[24px] shrink-0 rounded-[25px] border border-[#c4c4c4] bg-white" />
}

export function ScanVariantBarcodesPopup({ variants, onSaveBarcodes, onClose }: {
  variants: DraftVariant[]; onSaveBarcodes: (map: Record<string, string>) => void; onClose: () => void
}) {
  const [mode, setMode] = useState<Mode>('scan')
  const [codes, setCodes] = useState<Record<string, string>>({})
  const [typed, setTyped] = useState('')
  const kept = variants.filter(v => v.barcode)
  const todo = variants.filter(v => !v.barcode)
  const active = todo.find(v => !codes[v.id])
  const name = (v: DraftVariant) => v.attrs.join(' / ')

  const conflict = useMemo(() => {
    const t = typed.trim()
    if (!t) return ''
    const dup = variants.find(v => v.barcode === t || Object.entries(codes).some(([id, c]) => c === t && id === v.id))
    if (dup) return `Already used on ${name(dup)}. Scan the ${active ? name(active) : ''} tag again.`
    if (EXISTING_BARCODE_COLLISION[t]) return `Already used on ${EXISTING_BARCODE_COLLISION[t]}. Scan the ${active ? name(active) : ''} tag again.`
    return ''
  }, [typed, codes, variants, active])

  const commit = () => {
    if (!active || !typed.trim() || conflict) return
    setCodes(c => ({ ...c, [active.id]: typed.trim() }))
    setTyped('')
  }
  const saved = Object.keys(codes).length
  const save = (close: () => void) => {
    if (mode === 'generate') {
      const map: Record<string, string> = {}
      todo.forEach((v, i) => { map[v.id] = `8901526300${130 + i}` })
      onSaveBarcodes(map)
    } else onSaveBarcodes(codes)
    close()
  }
  const cta = mode === 'generate' ? `Generate ${todo.length} barcode${todo.length === 1 ? '' : 's'}` : `Save ${saved} barcode${saved === 1 ? '' : 's'}`

  return (
    <VarPopup sheet x={420} y={180} width={600} onClose={onClose}
      title={`Barcodes for ${variants.length} variant${variants.length === 1 ? '' : 's'}`}
      subtitle="Use a USB or Bluetooth barcode scanner, or type the number"
      actions={close => <>
        <PopBtn variant="secondary" onClick={close}>Cancel</PopBtn>
        <PopBtn disabled={mode === 'scan' ? !saved : !todo.length} onClick={() => save(close)}>{cta}</PopBtn>
      </>}>
      <div className="flex w-full flex-col gap-[12px]">
        <p className="text-[12px] font-medium leading-[normal] text-black">How to add them</p>
        <div className="flex w-full flex-col rounded-[15px] border border-[#e4e4e4] px-[16px] py-[4px]">
          {OPTIONS.map((o, i) => (
            <div key={o.id} className="flex flex-col">
              {i > 0 && <DottedLine />}
              <button type="button" onClick={() => setMode(o.id)} className="flex w-full items-center gap-[12px] py-[12px] text-left">
                <div className="flex min-w-px flex-1 flex-col gap-[4px]">
                  <p className="text-[14px] font-medium leading-[normal] text-black">{o.title}</p>
                  <p className="text-[12px] leading-[normal] text-[#8a8989]">{o.desc}</p>
                </div>
                <Radio on={mode === o.id} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex w-full flex-col gap-[4px]">
          <div className="flex w-full items-center justify-between text-[12px] leading-[normal]">
            <p className="font-medium text-black">Selected variants</p>
            {kept.length > 0 && <p className="text-[#757575]">{kept.length} already {kept.length === 1 ? 'has a barcode' : 'have barcodes'}</p>}
          </div>
          <div className="flex max-h-[264px] w-full flex-col overflow-y-auto no-scrollbar">
            {variants.map((v, i) => {
              const isActive = mode === 'scan' && v.id === active?.id
              const meta = v.barcode ? { c: '#8a8989', t: `Already has one · ${v.barcode} · kept` }
                : codes[v.id] ? { c: '#01ae0f', t: `Saved · ${codes[v.id]}` }
                : isActive && conflict ? { c: '#e20013', t: conflict }
                : isActive ? { c: '#261f8e', t: 'Scanning now · scan the tag or type the number' }
                : mode === 'generate' ? { c: '#8a8989', t: 'A new barcode will be made' }
                : { c: '#8a8989', t: 'Waiting' }
              return (
                <div key={v.id} className="row-in flex flex-col">
                  {i > 0 && <DottedLine />}
                  <div className="flex w-full items-center gap-[12px] py-[8px]">
                    <Thumb src={v.img} size={48} />
                    <div className="flex min-w-px flex-1 flex-col gap-[8px]">
                      <ValueChips values={v.attrs} />
                      <p key={meta.t} className="check-in truncate text-[12px] leading-[normal]" style={{ color: meta.c }}>{meta.t}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {mode === 'scan' && active && (
          <div className="row-in flex w-full flex-col gap-[8px]">
            <p className="text-[12px] font-medium leading-[normal] text-[#646464]">Barcode for {name(active)}</p>
            <input autoFocus value={typed} inputMode="numeric" placeholder="Waiting for scanner…"
              onChange={e => setTyped(e.target.value.replace(/\D/g, ''))}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit() } }}
              className={`w-full rounded-[20px] border-[1.5px] bg-white p-[16px] text-[16px] leading-[normal] text-black caret-[#261f8e] outline-none placeholder:text-[#8c8c8c] ${conflict ? 'border-[#e20013]' : 'border-[#261f8e]'}`} />
          </div>
        )}
      </div>
    </VarPopup>
  )
}

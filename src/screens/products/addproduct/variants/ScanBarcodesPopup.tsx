// 3e Barcodes for N variants (x420 y180 w600) and 3f conflict state.
import { useEffect, useState } from 'react'
import { showPhoneLink, usePhoneScan } from '../../../../components/phoneScanner'
import useScanStatus from '../../../../components/useScanStatus'
import Button from '../../../../components/ui/Button'
import { barcodeOwner } from '../barcodeOwner'
import { type DraftVariant } from '../addProductState'
import { DottedLine, PopBtn, Thumb, ValueChips, VarPopup } from './bits'
import Radio from '../../../../components/ui/Radio'

type Mode = 'generate' | 'scan'
const OPTIONS: { id: Mode; title: string; desc: string }[] = [
  { id: 'generate', title: 'Generate barcodes', desc: 'We make a new barcode for each variant. Just print it and stick it on.' },
  { id: 'scan', title: 'Scan barcodes on the tags', desc: 'Scan the code already printed on each item' },
]


export function ScanVariantBarcodesPopup({ variants, firstCode, onSaveBarcodes, onClose }: {
  /** scanned on the form: goes to the first variant without a barcode */
  firstCode?: string
  variants: DraftVariant[]; onSaveBarcodes: (map: Record<string, string>) => void; onClose: () => void
}) {
  const [mode, setMode] = useState<Mode>('scan')
  const [codes, setCodes] = useState<Record<string, string>>({})
  const [typed, setTyped] = useState('')
  const kept = variants.filter(v => v.barcode)
  const { ready } = useScanStatus()
  const todo = variants.filter(v => !v.barcode)
  const active = todo.find(v => !codes[v.id])
  const name = (v: DraftVariant) => v.attrs.join(' / ')

  const conflictOf = (t: string) => {
    if (!t) return ''
    const dup = variants.find(v => v.barcode === t || Object.entries(codes).some(([id, c]) => c === t && id === v.id))
    if (dup) return `Already used on ${name(dup)}. Scan the ${active ? name(active) : ''} tag again.`
    const owner = barcodeOwner(t)
    if (owner) return `Already used on ${owner}. Scan the ${active ? name(active) : ''} tag again.`
    return ''
  }
  const conflict = conflictOf(typed.trim())

  const commit = (code = typed.trim()) => {
    if (!active || !code) return
    if (conflictOf(code)) return setTyped(code) // shown, so the message under the variant explains it
    setCodes(c => ({ ...c, [active.id]: code }))
    setTyped('')
  }
  usePhoneScan(mode === 'scan' && !!active, c => commit(c.replace(/\D/g, '')))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (firstCode) commit(firstCode) }, [])
  const saved = Object.keys(codes).length
  const save = (close: () => void) => {
    if (mode === 'generate') {
      const map: Record<string, string> = {}
      todo.forEach((v, i) => { map[v.id] = `8901526300${130 + i}` })
      onSaveBarcodes(map)
    } else onSaveBarcodes(codes)
    close()
  }
  const canSave = mode === 'scan' ? saved > 0 : todo.length > 0
  const cta = mode === 'generate' ? `Generate ${todo.length} barcode${todo.length === 1 ? '' : 's'}` : `Save ${saved} barcode${saved === 1 ? '' : 's'}`

  return (
    <VarPopup sheet width={600} onClose={onClose} submit={{ ctrl: true, run: close => canSave && save(close) }}
      title={`Barcodes for ${variants.length} variant${variants.length === 1 ? '' : 's'}`}
      subtitle="Use your phone or a barcode scanner, or type the number"
      actions={close => <>
        <PopBtn variant="secondary" keys="Esc" onClick={close}>Cancel</PopBtn>
        <PopBtn keys="Ctrl Enter" disabled={!canSave} onClick={() => save(close)}>{cta}</PopBtn>
      </>}>
      <div className="flex w-full flex-col gap-[12px]">
        <p className="text-body-small font-medium leading-[normal] text-ink">How to add them</p>
        <div className="flex w-full flex-col rounded-[15px] border border-default px-[16px] py-[4px]">
          {OPTIONS.map((o, i) => (
            <div key={o.id} className="flex flex-col">
              {i > 0 && <DottedLine />}
              <button type="button" onClick={() => setMode(o.id)} className="flex w-full items-center gap-[12px] py-[12px] text-left">
                <div className="flex min-w-px flex-1 flex-col gap-[4px]">
                  <p className="text-body-medium font-medium leading-[normal] text-ink">{o.title}</p>
                  <p className="text-body-small leading-[normal] text-muted">{o.desc}</p>
                </div>
                <Radio on={mode === o.id} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex w-full flex-col gap-[4px]">
          <div className="flex w-full items-center justify-between text-body-small leading-[normal]">
            <p className="font-medium text-ink">Selected variants</p>
            {kept.length > 0 && <p className="text-tertiary">{kept.length} already {kept.length === 1 ? 'has a barcode' : 'have barcodes'}</p>}
          </div>
          <div className="flex max-h-[264px] w-full flex-col overflow-y-auto slim-scrollbar edge-bar">
            {variants.map((v, i) => {
              const isActive = mode === 'scan' && v.id === active?.id
              const meta = v.barcode ? { c: 'var(--color-neutral-500)', t: `Already has one · ${v.barcode} · kept` }
                : codes[v.id] ? { c: 'var(--color-success)', t: `Saved · ${codes[v.id]}` }
                : isActive && conflict ? { c: 'var(--color-danger)', t: conflict }
                : isActive ? { c: 'var(--color-brand)', t: 'Scanning now · scan the tag or type the number' }
                : mode === 'generate' ? { c: 'var(--color-neutral-500)', t: 'A new barcode will be made' }
                : { c: 'var(--color-neutral-500)', t: 'Waiting' }
              return (
                <div key={v.id} className="row-in flex flex-col">
                  {i > 0 && <DottedLine />}
                  <div className="flex w-full items-center gap-[12px] py-[8px]">
                    <Thumb src={v.img} size={48} />
                    <div className="flex min-w-px flex-1 flex-col gap-[8px]">
                      <ValueChips values={v.attrs} />
                      <p key={meta.t} className="check-in truncate text-body-small leading-[normal]" style={{ color: meta.c }}>{meta.t}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {mode === 'scan' && active && (
          <div className="row-in flex w-full flex-col gap-[4px]">
            <p className="text-body-small font-medium leading-[normal] text-secondary">Barcode for {name(active)}</p>
            <div className="flex w-full items-center gap-[8px]">
              <input autoFocus value={typed} inputMode="numeric" placeholder="Waiting for scanner…"
                onChange={e => setTyped(e.target.value.replace(/\D/g, ''))}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit() } }}
                className={`h-[44px] min-w-0 flex-1 rounded-[14px] border-2 bg-surface px-[16px] text-body-large leading-[1.2] text-ink caret-brand outline-none placeholder:text-placeholder ${conflict ? 'border-danger' : 'border-brand'}`} />
              {!ready && <span data-connect-phone className="shrink-0"><Button size="md" variant="secondary" keys="Ctrl B" onClick={() => showPhoneLink(true)}>Connect phone</Button></span>}
            </div>
          </div>
        )}
      </div>
    </VarPopup>
  )
}

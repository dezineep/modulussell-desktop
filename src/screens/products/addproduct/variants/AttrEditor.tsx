// Variants 3a / 3a1 / 3a1b / 3a2 — the inline attribute table (desktop has no "Add attribute" sheet).
// Keyboard (handoff 02 §6b): Enter in a name → its values box; Enter or comma in values → pill; Enter on an empty values box → Generate;
// Backspace in an empty values box → removes the last pill; Tab moves as normal.
import { useEffect, useRef, useState } from 'react'
import type { AttrDef } from '../addProductState'
import { ic } from './assets'
import VariantsIllustration from './VariantsIllustration'
import { NavyKeys } from '../../../../components/ui/Kbd'

function buildCombinations(defs: AttrDef[]): string[][] {
  const active = defs.filter(d => d.name.trim() && d.values.length > 0)
  if (!active.length) return []
  return active.reduce<string[][]>((acc, def) => acc.flatMap(p => def.values.map(v => [...p, v])), [[]])
}

/** "4 sizes × 2 colours": value count + lower-case attribute name, plural when > 1. */
function breakdown(defs: AttrDef[]) {
  return defs.filter(d => d.name.trim() && d.values.length).map(d => {
    const n = d.name.trim().toLowerCase()
    return `${d.values.length} ${d.values.length > 1 && !n.endsWith('s') ? `${n}s` : n}`
  }).join(' × ')
}

const newRow = (): AttrDef => ({ id: `a-${Date.now()}-${Math.round(Math.random() * 1e4)}`, name: '', values: [] })

export default function AttrEditor({ attrs, setAttrs, onGenerate, onBack }: {
  attrs: AttrDef[]
  setAttrs: (fn: (prev: AttrDef[]) => AttrDef[]) => void
  onGenerate: (combos: string[][]) => void
  /** shown when variants already exist (came here from "Edit attributes") */
  onBack?: () => void
}) {
  const [typing, setTyping] = useState<Record<string, string>>({})
  const [focusId, setFocusId] = useState<string | null>(null)
  const nameRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const valRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const focusNext = useRef<string | null>(attrs.length === 1 && !attrs[0].name ? attrs[0].id : null)

  useEffect(() => {
    if (focusNext.current) { nameRefs.current[focusNext.current]?.focus(); focusNext.current = null }
  })

  const combos = buildCombinations(attrs)
  const anyValue = attrs.some(a => a.values.length > 0)
  const last = attrs[attrs.length - 1]
  const typedHere = focusId ? (typing[focusId] ?? '').trim() : ''

  const patch = (id: string, p: Partial<AttrDef>) => setAttrs(prev => prev.map(a => (a.id === id ? { ...a, ...p } : a)))
  const commit = (id: string, raw: string) => {
    const vals = raw.split(',').map(s => s.trim()).filter(Boolean)
    setTyping(t => ({ ...t, [id]: '' }))
    if (!vals.length) return
    setAttrs(prev => prev.map(a => (a.id === id ? { ...a, values: [...a.values, ...vals.filter(v => !a.values.includes(v))] } : a)))
  }
  const removeValue = (id: string, v: string) => setAttrs(prev => prev.map(a => (a.id === id ? { ...a, values: a.values.filter(x => x !== v) } : a)))
  const removeRow = (id: string) => setAttrs(prev => (prev.length <= 1 ? [newRow()] : prev.filter(a => a.id !== id)))
  const addRow = () => {
    if (!last.name.trim()) return
    const r = newRow()
    focusNext.current = r.id
    setAttrs(prev => [...prev, r])
  }

  return (
    <div className="flex w-full flex-col gap-[16px]">
      {/* Table: head + rows (no card around it) */}
      <div className="flex w-full flex-col">
        <div className="flex w-full items-center gap-[12px] pb-[4px] text-[12px] font-medium leading-[normal] text-[#8a8989]">
          <p className="w-[220px] shrink-0">Attribute</p>
          <p className="min-w-px flex-1">Values · press Enter or comma after each</p>
        </div>
        {attrs.map(a => {
          const empty = !a.name && !a.values.length
          return (
            <div key={a.id} className="row-in flex w-full items-center gap-[8px] py-[8px]">
              <input
                ref={el => { nameRefs.current[a.id] = el }}
                value={a.name}
                onChange={e => patch(a.id, { name: e.target.value })}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); valRefs.current[a.id]?.focus() } }}
                placeholder="e.g. Size, Colour, Flavour"
                className="min-h-[46px] w-[220px] shrink-0 rounded-[12px] border-2 border-[#c4c4c4] bg-white px-[12px] py-[8px] text-[14px] font-medium text-[#2b2b2b] caret-[#261f8e] outline-none placeholder:font-normal placeholder:text-[#8c8c8c] focus:border-[#261f8e]"
              />
              <div
                onClick={() => valRefs.current[a.id]?.focus()}
                className={`flex min-h-[46px] min-w-px flex-1 cursor-text flex-wrap items-center gap-[8px] rounded-[12px] bg-white py-[4px] pl-[8px] pr-[12px] ${focusId === a.id ? 'shadow-[inset_0_0_0_1.5px_#261f8e]' : 'shadow-[inset_0_0_0_1px_#e4e4e4]'}`}
              >
                {a.values.map(v => (
                  <span key={v} className="add-in flex shrink-0 items-center gap-[4px] rounded-[30px] bg-[rgba(38,31,142,0.1)] py-[8px] pl-[12px] pr-[8px] text-[14px] font-medium leading-[normal] text-[#261f8e]">
                    {v}
                    <button type="button" aria-label={`Remove ${v}`} onClick={e => { e.stopPropagation(); removeValue(a.id, v) }} className="press flex shrink-0 items-center rounded-full hover:bg-[rgba(38,31,142,0.1)]">
                      <img alt="" src={ic.pillX} className="block size-[16px]" />
                    </button>
                  </span>
                ))}
                <input
                  ref={el => { valRefs.current[a.id] = el }}
                  value={typing[a.id] ?? ''}
                  onFocus={() => setFocusId(a.id)}
                  onBlur={() => setFocusId(f => (f === a.id ? null : f))}
                  onChange={e => {
                    const v = e.target.value
                    if (v.includes(',')) commit(a.id, v)
                    else setTyping(t => ({ ...t, [a.id]: v }))
                  }}
                  onKeyDown={e => {
                    // Enter adds the typed value; Enter again on an empty box generates the variants
                    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if ((typing[a.id] ?? '').trim()) commit(a.id, typing[a.id] ?? ''); else if (combos.length) onGenerate(combos) }
                    else if (e.key === 'Backspace' && !(typing[a.id] ?? '') && a.values.length) removeValue(a.id, a.values[a.values.length - 1])
                  }}
                  placeholder={a.values.length ? 'Add more…' : 'Type a value, press Enter'}
                  className="min-w-[120px] flex-1 bg-transparent py-[8px] pl-[4px] text-[14px] text-[#2b2b2b] caret-[#261f8e] outline-none placeholder:text-[#8c8c8c]"
                />
              </div>
              <button
                type="button"
                aria-label="Remove attribute"
                onClick={() => removeRow(a.id)}
                className={`press flex shrink-0 items-center justify-center rounded-[17.6px] bg-[rgba(217,45,32,0.05)] p-[8px] hover:bg-[rgba(217,45,32,0.1)] ${empty ? 'opacity-30' : ''}`}
              >
                <img alt="" src={ic.trash24} className="block size-[24px]" />
              </button>
            </div>
          )
        })}
        <button
          type="button"
          onClick={addRow}
          disabled={!last.name.trim()}
          className={`press flex items-center gap-[8px] self-start py-[16px] text-[14px] font-medium leading-[normal] text-[#261f8e] ${last.name.trim() ? 'hover:underline' : 'cursor-default opacity-40'}`}
        >
          <img alt="" src={ic.plus14} className="block size-[14px]" />
          Add another attribute
        </button>
      </div>

      {typedHere && (
        <p key="hint" className="row-in text-[12px] leading-[normal] text-[#8a8989]">
          Press Enter or comma to add “{typedHere}” · Backspace removes the last value
        </p>
      )}

      {/* Preview + Generate */}
      <div className="flex w-full flex-col gap-[16px]">
        {combos.length > 0 && (
          <div className="row-in flex w-full flex-col gap-[8px]">
            <p className="flex items-baseline gap-[8px] whitespace-nowrap">
              <span className="text-[14px] font-semibold leading-[normal] text-[#2b2b2b]">{combos.length} variant{combos.length === 1 ? '' : 's'} will be created</span>
              <span className="text-[13px] leading-[normal] text-[#8a8989]">· {breakdown(attrs)}</span>
            </p>
            <div className="flex w-full flex-wrap gap-[8px]">
              {combos.map(c => (
                <span key={c.join('|')} className="add-in whitespace-nowrap rounded-[8px] bg-[#f2f2f6] px-[8px] py-[4px] text-[12px] font-medium leading-[1.2] text-[#444]">{c.join(' · ')}</span>
              ))}
            </div>
          </div>
        )}
        <div className="flex items-center gap-[8px]">
          <button
            type="button"
            disabled={!combos.length}
            onClick={() => onGenerate(combos)}
            className={`flex items-center justify-center gap-[8px] whitespace-nowrap rounded-[30px] bg-[#261f8e] px-[20px] py-[10px] text-[14px] font-medium leading-[1.2] tracking-[-0.42px] text-white ${combos.length ? 'press' : 'cursor-default opacity-40'}`}
          >
            {combos.length ? `Generate ${combos.length} Variant${combos.length === 1 ? '' : 's'}` : 'Generate variants'}
            <NavyKeys k="Enter" />
          </button>
          {onBack && (
            <button type="button" onClick={onBack} className="press rounded-[30px] bg-white px-[20px] py-[10px] text-[14px] font-medium leading-[1.2] tracking-[-0.42px] text-[#261f8e] shadow-[inset_0_0_0_1px_#261f8e]">
              Back to variants
            </button>
          )}
        </div>
      </div>

      {!anyValue && (
        <div className="row-in flex w-full items-center gap-[16px] rounded-[16px] bg-[rgba(38,31,142,0.05)] px-[16px] py-[16px]">
          <VariantsIllustration />
          <div className="flex min-w-px flex-1 flex-col gap-[4px]">
            <p className="text-[15px] font-medium leading-[normal] text-[#2b2b2b]">What makes each variant different?</p>
            <p className="text-[13px] leading-[normal] text-[#8a8989]">Name an attribute like Size or Flavour, then type its values. Every combination becomes a variant.</p>
          </div>
        </div>
      )}
    </div>
  )
}

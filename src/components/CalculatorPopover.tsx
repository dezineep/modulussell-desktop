// 02 · Home · Calculator (Figma 3204:33250, popover 3163:32848 at x1010 y81, 414×625). Working calculator.
import { useEffect, useRef, useState } from 'react'
import { useStage } from '../nav'

const ICON = {
  sign: "/figma/5dd78b8e-5c87-492c-8b98-f501c6c3a4e3.svg",
  pct: "/figma/ca18607f-6ad5-4710-8246-854a2f4e9e1d.svg",
  del: "/figma/eb1faf3e-2639-4776-9a30-af11e2b77e54.svg",
  div: "/figma/2e908d0b-8cb3-4c8e-b72d-3babc35e3c8c.svg",
  mul: "/figma/4ac6724d-a48f-4f49-9db3-a8fcc9688a58.svg",
  add: "/figma/68df7e43-d9d6-4ee1-9850-37516346e4c7.svg",
  sub: "/figma/d5071c7d-c12d-4b8f-8fa3-9b117394c3a5.svg",
  eq: "/figma/b3203fe9-6644-4a1f-9eee-05678a9837b6.svg",
}

type Tone = 'grey' | 'navy' | 'red'
type K = { id: string; label?: string; icon?: string; tone: Tone; flip?: boolean }
const TONE: Record<Tone, string> = { grey: 'bg-[#efefef] hover:bg-[#e6e6e6]', navy: 'bg-[rgba(38,31,142,0.1)] hover:bg-[rgba(38,31,142,0.16)]', red: 'bg-[rgba(242,0,4,0.1)] hover:bg-[rgba(242,0,4,0.16)]' }
const n = (d: string): K => ({ id: d, label: d, tone: 'grey' })
// Keypad laid out in columns, exactly as the Figma frame.
const COLUMNS: K[][] = [
  [{ id: 'AC', label: 'AC', tone: 'red' }, n('7'), n('4'), n('1'), n('0')],
  [{ id: '±', icon: ICON.sign, tone: 'navy' }, n('8'), n('5'), n('2'), n('.')],
  [{ id: '%', icon: ICON.pct, tone: 'navy' }, n('9'), n('6'), n('3'), { id: 'del', icon: ICON.del, tone: 'red', flip: true }],
  [{ id: '/', icon: ICON.div, tone: 'navy' }, { id: '*', icon: ICON.mul, tone: 'navy' }, { id: '+', icon: ICON.add, tone: 'navy' }, { id: '-', icon: ICON.sub, tone: 'navy' }, { id: '=', icon: ICON.eq, tone: 'navy' }],
]
const SYM: Record<string, string> = { '/': '÷', '*': '×', '+': '+', '-': '−' }

function evaluate(expr: string): string {
  if (!/^[\d.+\-*/ ]+$/.test(expr)) return ''
  try {
    // eslint-disable-next-line no-new-func
    const v = Function(`"use strict";return (${expr})`)() as number
    return Number.isFinite(v) ? String(Math.round(v * 100) / 100) : ''
  } catch { return '' }
}

/** Physical key → calculator key. Enter/= equals, Backspace deletes, Delete or C clears. */
function keyOf(e: KeyboardEvent): string | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null
  const k = e.key
  if (/^[0-9.+\-*/%]$/.test(k)) return k
  if (k === 'x' || k === 'X') return '*'
  if (k === 'Enter' || k === '=') return '='
  if (k === 'Backspace') return 'del'
  if (k === 'Delete' || k === 'c' || k === 'C') return 'AC'
  if (k === ',') return '.'
  return null
}

function Key({ k, onPress, pressed }: { k: K; onPress: (id: string) => void; pressed: boolean }) {
  return (
    <button tabIndex={-1} onClick={() => onPress(k.id)}
      className={`${TONE[k.tone]} flex flex-col items-center p-[16px] rounded-[20px] shrink-0 w-full transition-[transform,filter] duration-100 ${pressed ? 'scale-[0.94] brightness-95' : ''}`}>
      {k.label ? (
        <p className={`font-medium leading-none text-[30px] tracking-[-0.3px] whitespace-nowrap h-[30px] ${k.tone === 'red' ? 'text-[#f20004]' : 'text-[#535354]'}`}>{k.label}</p>
      ) : (
        <img alt={k.id} className={`block size-[30px] ${k.flip ? 'rotate-180 -scale-y-100' : ''}`} src={k.icon} />
      )}
    </button>
  )
}

export default function CalculatorPopover({ onClose, onCreateOrder }: { onClose: () => void; onCreateOrder: () => void }) {
  const [expr, setExpr] = useState('20+436')
  const [result, setResult] = useState('456')
  const ref = useRef<HTMLDivElement>(null)
  const [pressed, setPressed] = useState<string | null>(null)
  // Figma draws it 625 tall on a 1024 frame; keep that share of the screen on shorter (wide) windows
  const { height } = useStage()
  const fit = Math.min(1, Math.max(0.7, height / 1024))

  useEffect(() => {
    const down = (e: MouseEvent) => {
      const t = e.target as Element
      // the top-bar calculator button toggles it itself
      if (ref.current && !ref.current.contains(t) && !t.closest?.('[data-calc-toggle]')) onClose()
    }
    const key = (e: KeyboardEvent) => {
      // capture phase + stopPropagation: while open, the calculator owns Esc / digits / Enter (the page behind must not react)
      if (e.key === 'Escape') { e.stopPropagation(); return onClose() }
      const t = e.target
      if (t instanceof Element && t.closest('input, textarea, [contenteditable="true"]')) return // typing in the top-bar search
      const id = keyOf(e)
      if (!id) return
      e.preventDefault()
      e.stopPropagation()
      pressRef.current(id)
      setPressed(id)
    }
    const up = () => setPressed(null)
    setTimeout(() => document.addEventListener('mousedown', down))
    window.addEventListener('keydown', key, true)
    document.addEventListener('keyup', up)
    return () => { document.removeEventListener('mousedown', down); window.removeEventListener('keydown', key, true); document.removeEventListener('keyup', up) }
  }, [onClose])

  const press = (id: string) => {
    if (id === 'AC') { setExpr(''); setResult('0'); return }
    if (id === 'del') { const e = expr.slice(0, -1); setExpr(e); setResult(evaluate(e) || '0'); return }
    if (id === '=') { const r = evaluate(expr); if (r) { setExpr(r); setResult(r) } return }
    if (id === '±') { const r = evaluate(expr); if (r) { const v = String(-Number(r)); setExpr(v); setResult(v) } return }
    if (id === '%') { const r = evaluate(expr); if (r) { const v = String(Number(r) / 100); setExpr(v); setResult(v) } return }
    const e = expr + id
    setExpr(e)
    const r = evaluate(e)
    if (r) setResult(r)
  }
  const pressRef = useRef(press)
  pressRef.current = press

  return (
    <div ref={ref} style={{ scale: fit < 1 ? String(fit) : undefined }} // `scale`, not transform, so the pop-in animation can't override it
      className="absolute right-[16px] top-[81px] origin-top-right w-[414px] h-[625px] bg-white border border-[#e4e4e4] border-solid flex flex-col gap-[12px] items-start overflow-clip p-[16px] rounded-[28px] z-20 pop-in">
      <div className="flex flex-col gap-[4px] items-start shrink-0">
        <p className="font-medium leading-[1.1] text-[20px] text-black tracking-[-0.4px] whitespace-nowrap">Calculator</p>
        <p className="font-normal leading-[1.1] text-[#777] text-[12px] tracking-[-0.24px] whitespace-nowrap">Calculate and create bill or expense directly</p>
      </div>
      <div className="flex flex-col gap-[16px] items-start shrink-0 w-[380px]">
        <div className="flex flex-col gap-[8px] h-[115px] items-start justify-end leading-none py-[4px] rounded-[15px] shrink-0 w-full">
          <p className="font-normal text-[#8e8e8e] text-[20px] tracking-[-0.2px] w-full h-[20px] overflow-hidden whitespace-nowrap text-ellipsis">{expr.replace(/[/*+\-]/g, m => SYM[m])}{expr ? ' = ' : ''}</p>
          <p className="font-medium text-[#454547] text-[45px] tracking-[-0.45px] w-full overflow-hidden whitespace-nowrap">{result}</p>
        </div>
        <div className="flex gap-[8px] items-center shrink-0 w-full">
          {COLUMNS.map((col, i) => (
            <div key={i} className="flex flex-[1_0_0] flex-col gap-[8px] items-start min-w-px">
              {col.map(k => <Key key={k.id} k={k} onPress={press} pressed={pressed === k.id} />)}
            </div>
          ))}
        </div>
        <div className="flex gap-[8px] items-start shrink-0 w-[380px]">
          {[{ label: 'Create Expenses', on: onClose }, { label: 'Create Order', on: onCreateOrder }].map(b => (
            <button key={b.label} onClick={b.on} className="border border-[#bbb] border-solid flex flex-[1_0_0] gap-[8px] items-center justify-center min-w-px p-[16px] rounded-[40px] hover:bg-[rgba(38,31,142,0.04)]">
              <p className="font-medium leading-[1.2] text-[#261f8e] text-[16px] text-center tracking-[-0.48px] whitespace-nowrap">{b.label}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

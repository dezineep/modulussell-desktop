// 02 · Home · Calculator (Figma 3204:33250, pop-up 3163:32848), centred. The answer can start an expense (E) or an order (O).
import { Fragment, useEffect, useReducer, useRef, useState } from 'react'
import { OPS, evaluate, round2, withCommas } from '../lib/calc'
import Button from './ui/Button'
import Kbd from './ui/Kbd'
import ModalShell from './ui/ModalShell'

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
type K = { id: string; name?: string; icon?: string; /** its keyboard key, shown as a small cap */ cap?: string; tone: Tone; flip?: boolean }
const TONE: Record<Tone, string> = { grey: 'bg-neutral-100 hover:bg-neutral-200', navy: 'bg-brand/10 hover:bg-brand/16', red: 'bg-danger-500/10 hover:bg-danger-500/16' }
const n = (d: string): K => ({ id: d, tone: 'grey' })
// Keypad laid out in columns, exactly as the Figma frame.
const COLUMNS: K[][] = [
  [{ id: 'AC', name: 'Clear', cap: 'C', tone: 'red' }, n('7'), n('4'), n('1'), n('0')],
  [{ id: '±', name: 'Plus or minus', cap: 'N', icon: ICON.sign, tone: 'navy' }, n('8'), n('5'), n('2'), n('.')],
  [{ id: '%', name: 'Percent', cap: 'P', icon: ICON.pct, tone: 'navy' }, n('9'), n('6'), n('3'), { id: 'del', name: 'Delete', cap: 'Bksp', icon: ICON.del, tone: 'red', flip: true }],
  [{ id: '÷', name: 'Divide', cap: '/', icon: ICON.div, tone: 'navy' }, { id: '×', name: 'Multiply', cap: 'X', icon: ICON.mul, tone: 'navy' }, { id: '+', name: 'Add', icon: ICON.add, tone: 'navy' }, { id: '−', name: 'Subtract', icon: ICON.sub, tone: 'navy' }, { id: '=', name: 'Equals', cap: 'Enter', icon: ICON.eq, tone: 'navy' }],
]

/** Physical key → calculator key. Enter/= equals, Backspace deletes, Delete or C clears, N ±, P %, ← → move the cursor. */
const TYPED: Record<string, string> = {
  '*': '×', x: '×', '/': '÷', '-': '−', '+': '+', '%': '%', ',': '.', '.': '.', '=': '=', enter: '=', backspace: 'del', delete: 'AC', c: 'AC', n: '±', p: '%',
  arrowleft: 'left', arrowright: 'right', home: 'home', end: 'end',
}
const keyOf = (key: string): string | undefined => (/^\d$/.test(key) ? key : TYPED[key.toLowerCase()])

function Key({ k, onPress, pressed }: { k: K; onPress: (id: string) => void; pressed: boolean }) {
  return (
    // keeps the focus off the keypad, so Enter stays "="
    <button type="button" tabIndex={-1} aria-label={k.name ?? k.id} onMouseDown={e => e.preventDefault()} onClick={() => onPress(k.id)}
      className={`${TONE[k.tone]} relative flex items-center justify-center py-[16px] rounded-[20px] shrink-0 w-full transition-[transform,filter] duration-100 ${pressed ? 'scale-[0.94] brightness-95' : ''}`}>
      {k.icon
        ? <img alt="" className={`block size-[30px] ${k.flip ? 'rotate-180 -scale-y-100' : ''}`} src={k.icon} />
        : <span className={`font-medium leading-none text-display-medium tracking-[-0.3px] h-[30px] ${k.tone === 'red' ? 'text-danger-500' : 'text-neutral-740'}`}>{k.id}</span>}
      {/* off to the side, so every symbol stays in line with the digits */}
      {k.cap && <Kbd className="absolute right-[8px] top-1/2 -translate-y-1/2">{k.cap}</Kbd>}
    </button>
  )
}

type Sum = {
  /** the big line: what is typed, or the answer after "=" */
  expr: string
  /** cursor: characters before it */
  at: number
  /** "=" was pressed: the next digit starts a new sum */
  done: boolean
  /** the small line above: the finished sum, or why there is no answer. Any other key clears it */
  top: string
}
const EMPTY: Sum = { expr: '', at: 0, done: false, top: '' }
const pretty = (expr: string) => withCommas(expr).join('').replace(/(.)([+−×÷])/g, '$1 $2 ')

/** A key, or a number to put the cursor there. Everything is typed and deleted at the cursor. */
function reduce(s: Sum, id: string | number): Sum {
  const to = (at: number): Sum => ({ ...s, at: Math.max(0, Math.min(s.expr.length, at)), done: false, top: '' })
  if (typeof id === 'number') return to(id)
  const { expr, at } = s
  const isOp = (c: string | undefined) => !!c && OPS.includes(c)
  if (id === 'left') return to(at - 1)
  if (id === 'right') return to(at + 1)
  if (id === 'home') return to(0)
  if (id === 'end') return to(expr.length)
  if (id === 'AC') return EMPTY
  if (id === 'del') return at ? { ...EMPTY, expr: expr.slice(0, at - 1) + expr.slice(at), at: at - 1 } : s
  if (id === '=' || id === '±' || id === '%') {
    const v = round2(evaluate(expr))
    if (!expr) return s
    if (!Number.isFinite(v)) return { ...s, top: 'Can’t divide by 0' }
    const out = String(id === '±' ? -v : id === '%' ? round2(v / 100) : v).replace('-', '−')
    const sum = expr.replace(/[+−×÷]$/, '')
    return { expr: out, at: out.length, done: true, top: id === '=' && /.[+−×÷]/.test(sum) ? `${pretty(sum)} =` : '' }
  }
  let from = at, until = at
  if (isOp(id)) {
    if (!at && id !== '−') return s
    if (isOp(expr[at - 1])) from-- // a new sign replaces the one beside the cursor
    else if (isOp(expr[at])) until++
    if (!from && id !== '−') return s
  } else if (s.done) return { ...EMPTY, expr: id, at: id.length }
  else if (expr.length >= 40 || (id === '.' && (/\.\d*$/.test(expr.slice(0, at)) || /^\d*\./.test(expr.slice(at))))) return s
  return { ...EMPTY, expr: expr.slice(0, from) + id + expr.slice(until), at: from + 1 }
}

/** onExpense / onOrder get the answer, or undefined when there is nothing above 0 to use. */
export default function CalculatorModal({ onClose, onExpense, onOrder }: {
  onClose: () => void; onExpense: (amount?: number) => void; onOrder: (amount?: number) => void
}) {
  const [{ expr, at, top }, press] = useReducer(reduce, EMPTY)
  const [pressed, setPressed] = useState<string | null>(null)
  const value = round2(evaluate(expr))
  const amount = value > 0 ? value : undefined

  // a long sum scrolls sideways to keep the cursor in view
  const caret = useRef<HTMLSpanElement>(null)
  useEffect(() => { caret.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [expr, at]) // braces: new Chrome returns a Promise here

  const act = useRef({ expense: () => {}, order: () => {} })
  act.current = { expense: () => onExpense(amount), order: () => onOrder(amount) }
  useEffect(() => {
    // capture phase: while open, the calculator owns digits, Enter, E and O (the page behind must not react). Esc is ModalShell's
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Enter' && e.target instanceof Element && e.target.closest('button')) return // Tab + Enter presses that button
      const go = e.code === 'KeyE' ? act.current.expense : e.code === 'KeyO' ? act.current.order : null
      const id = keyOf(e.key)
      if (!go && !id) return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (go) { if (!e.repeat) go() }
      else if (id) { press(id); setPressed(id) }
    }
    const up = () => setPressed(null)
    window.addEventListener('keydown', key, true)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', key, true); window.removeEventListener('keyup', up) }
  }, [])

  return (
    <ModalShell fits width={640} title="Calculator" subtitle="Use the answer in an expense or an order" gapClass="gap-[16px]" onClose={onClose}
      footer={<div className="flex gap-[8px]">
        <Button variant="secondary" fill keys="E" onClick={() => act.current.expense()}>Create expense</Button>
        <Button variant="secondary" fill keys="O" onClick={() => act.current.order()}>Create order</Button>
      </div>}>
      <div className="flex flex-col gap-[16px]">
        <div className="flex flex-col gap-[8px] h-[88px] justify-end leading-none text-right">
          <p aria-live="polite" className="h-[24px] truncate text-heading-h2 leading-[24px] text-tertiary">{top}</p>
          {/* click between two digits to put the cursor there */}
          <div data-sum className="overflow-x-auto no-scrollbar w-full">
            <p className={`flex items-center ml-auto w-max h-[56px] px-[2px] font-medium tracking-[-0.45px] text-neutral-780 ${expr.length <= 11 ? 'text-display-xlarge' : expr.length <= 20 ? 'text-display-small' : 'text-heading-h1'}`}>
              {!expr && <span className="text-placeholder">0</span>}
              {[...withCommas(expr), ''].map((c, i) => (
                <Fragment key={i}>
                  {i === at && <span key={`${expr}${at}`} ref={caret} aria-hidden className="caret-blink shrink-0 w-[2px] h-[1.1em] -mx-[1px] rounded-[1px] bg-brand" />}
                  {c && <span className={`cursor-text ${OPS.includes(c) && i ? 'px-[0.2em]' : ''}`}
                    onClick={e => { const r = e.currentTarget.getBoundingClientRect(); press(e.clientX > r.left + r.width / 2 ? i + 1 : i) }}>{c}</span>}
                </Fragment>
              ))}
            </p>
          </div>
        </div>
        <div className="flex gap-[8px] items-center">
          {COLUMNS.map((col, i) => (
            <div key={i} className="flex flex-[1_0_0] flex-col gap-[8px] items-start min-w-px">
              {col.map(k => <Key key={k.id} k={k} onPress={press} pressed={pressed === k.id} />)}
            </div>
          ))}
        </div>
      </div>
    </ModalShell>
  )
}

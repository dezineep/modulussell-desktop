// Small shared pieces for the Variants step: dotted row divider, value chips, 40/48px thumb, the 10/20 · 14px pop-up
// button and the stacked pop-up shell (Figma "Pop-up · …": white r28 p28, header + Close, body, divider, footer).
import { phoneLinkOpen } from '../../../../components/phoneScanner'
import { useEffect, useRef, type ReactNode } from 'react'
import Button from '../../../../components/ui/Button'
import { FrameBox, StagePortal } from '../../../../nav'
import Overlay from '../../../../components/ui/Overlay'
import { keysIntoButtons, type FooterHint } from '../../../../components/ui/PopupFooter'
import { KbdHint } from '../../../../components/ui/Kbd'
import CloseButton from '../../../../components/ui/CloseButton'
import { useExit } from '../../../../components/ui/useExit'
import { ic } from './assets'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/** Row divider: #E4E4E4 dashes 8 on / 8 off, painted 1px above its 0-tall slot (Figma "Separator" / "Line"). */
export function DottedLine({ className }: { className?: string }) {
  return (
    <div className={cx('relative h-0 w-full shrink-0', className)}>
      <div className="absolute inset-x-0 top-[-1px] h-px bg-[linear-gradient(to_right,#e4e4e4_50%,transparent_50%)] bg-[length:16px_1px]" />
    </div>
  )
}

/** Variant value chips ("S" "Black"): #f2f2f6, r8, px8 py4, 12px medium. */
export function ValueChips({ values, tone = '#444' }: { values: string[]; tone?: string }) {
  return (
    <div className="flex shrink-0 items-start gap-[6px] overflow-clip">
      {values.map(v => (
        <span key={v} className="shrink-0 whitespace-nowrap rounded-[8px] bg-[#f2f2f6] px-[8px] py-[4px] text-[12px] font-medium leading-[1.2]" style={{ color: tone }}>{v}</span>
      ))}
    </div>
  )
}

/** Variant thumb: photo, or the grey package placeholder. 40px r10 in tables, 48px r12 in pop-up lists. */
export function Thumb({ src, size = 40, onClick }: { src?: string; size?: 40 | 48; onClick?: () => void }) {
  const r = size === 40 ? 'rounded-[10px]' : 'rounded-[12px]'
  const body = src
    ? <img alt="" src={src} className={cx('block size-full object-cover', r)} />
    : <span className={cx('flex size-full items-center justify-center bg-[rgba(111,111,111,0.08)]', r)}><img alt="" src={ic.placeholder} className="block size-[24px]" /></span>
  const cls = cx('relative shrink-0 overflow-clip', r)
  return onClick
    ? <button type="button" onClick={onClick} className={cx(cls, 'press')} style={{ width: size, height: size }}>{body}</button>
    : <span className={cls} style={{ width: size, height: size }}>{body}</span>
}

/** PG/Button at pop-up-on-modal size: 10/20 padding, 14px medium, r30. */
export function PopBtn({ children, variant = 'primary', onClick, disabled, keys }: {
  children: ReactNode; variant?: 'primary' | 'secondary' | 'danger'; onClick?: () => void; disabled?: boolean; keys?: string
}) {
  return <Button size="md" variant={variant} disabled={disabled} onClick={onClick} keys={keys}>{children}</Button>
}
PopBtn.keyable = true // footer hints move their keys into it

/** What the main button's key does: Enter, or Ctrl Enter where Enter already has a job (adding a typed barcode). */
type Submit = { ctrl?: boolean; run: (close: () => void) => void }

/** open pop-ups, top one last: only that one hears the keys */
const OPEN: object[] = []

/** Esc and the main key (capture phase, so the modal under the pop-up doesn't also act). */
function usePopupKeys(root: React.RefObject<HTMLElement | null>, close: () => void, submit?: Submit) {
  const ref = useRef({ close, submit })
  ref.current = { close, submit }
  useEffect(() => {
    OPEN.push(ref)
    const k = (e: KeyboardEvent) => {
      if (OPEN[OPEN.length - 1] !== ref || phoneLinkOpen()) return
      const { close, submit } = ref.current
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); return }
      if (e.key !== 'Enter' || !submit || e.repeat || !!submit.ctrl !== (e.ctrlKey || e.metaKey)) return
      // plain Enter on one of the pop-up's own buttons presses that button (Cancel)
      if (!submit.ctrl && e.target instanceof HTMLButtonElement && root.current?.contains(e.target)) return
      e.stopPropagation(); e.preventDefault(); submit.run(close)
    }
    window.addEventListener('keydown', k, true)
    return () => { window.removeEventListener('keydown', k, true); OPEN.splice(OPEN.indexOf(ref), 1) }
  }, [root])
}

/** Stacked pop-up at Figma frame coordinates. `sheet` = the 3e PG/Sheet Header look (p24 r24 gap16, header gap 6). */
export function VarPopup({ width, title, subtitle, onClose, hints, note, left, actions, sheet, fullActions, submit, children }: {
  width: number; title: ReactNode; subtitle?: ReactNode; onClose: () => void
  hints?: FooterHint[]; note?: ReactNode; /** replaces the key hints on the footer's left */ left?: ReactNode; actions: (close: () => void) => ReactNode; sheet?: boolean
  submit?: Submit
  /** footer buttons share the full width, left to right (no hints column) */ fullActions?: boolean; children: ReactNode
}) {
  const [closing, close] = useExit(onClose)
  const root = useRef<HTMLDivElement>(null)
  usePopupKeys(root, close, submit)
  const foot = keysIntoButtons(hints ?? [], actions(close))
  return (
    <StagePortal>
      <div ref={root} className="absolute inset-0">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox>
          {/* centred in the frame, like every pop-up */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className={cx('pointer-events-auto flex flex-col overflow-clip bg-white', sheet ? 'gap-[16px] rounded-[24px] p-[24px]' : 'gap-[24px] rounded-[28px] p-[24px]', closing ? 'pop-out' : 'pop-in')}
            style={{ width }}>
            <div className={cx('flex w-full gap-[8px]', sheet ? 'items-start' : 'items-center')}>
              <div className={cx('flex min-w-px flex-1 flex-col', 'gap-[4px]')}>
                <p className="whitespace-nowrap text-[20px] font-medium leading-[1.1] tracking-[-0.4px] text-black">{title}</p>
                {subtitle != null && <p className={cx('whitespace-nowrap text-[12px] tracking-[-0.24px] text-[#757575]', sheet ? 'leading-[1.2]' : 'leading-[1.1]')}>{subtitle}</p>}
              </div>
              <CloseButton onClick={close} />
            </div>
            {children}
            <div className="flex w-full flex-col gap-[24px]">
              <FooterRule />
              {fullActions ? (
                <div className="flex w-full items-center gap-[16px] [&>*]:flex-1">{foot.actions}</div>
              ) : <div className="flex w-full items-center gap-[12px]">
                <div className="flex min-w-px flex-[1_0_0] items-center gap-[16px] py-[2px]">
                  {left ?? foot.hints.map((h, i) => <KbdHint key={i} {...h} />)}
                  {note && <span key={String(note)} className="row-in min-w-px truncate text-[12px] leading-[normal] text-[#787878]">{note}</span>}
                </div>
                <div className="flex shrink-0 items-center gap-[8px]">{foot.actions}</div>
              </div>}
            </div>
          </div>
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}

/** Footer divider: solid 1px #E4E4E4 (Figma "Separator" above pop-up footers is solid, unlike row dividers). */
function FooterRule() {
  return <div className="relative h-0 w-full"><div className="absolute inset-x-0 top-[-1px] h-px bg-[#e4e4e4]" /></div>
}

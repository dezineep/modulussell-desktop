// Shared modal container wrapping Overlay + FrameBox + Escape handling + standard Figma header & scrollable body.
import { useEffect, useRef, type ReactNode } from 'react'
import CloseButton from './CloseButton'
import Overlay from './Overlay'
import { SheetButtons } from './Button'
import { useExit } from './useExit'
import { useTopKeys } from '../topKeys'
import { GLIDE } from '../device'
import { useStage } from '../../nav'

type ModalShellProps = {
  title: ReactNode
  subtitle?: ReactNode
  headerRight?: ReactNode
  footer?: ReactNode
  width?: number
  heightClass?: string
  maxHeightClass?: string
  paddingClass?: string
  gapClass?: string
  zClass?: string
  /** the sheet itself doesn't scroll: its content is short, or scrolls in its own list */
  fits?: boolean
  /** opens over pop-ups of any kind: it alone gets the keys (Esc closes it, the rest come here; true = used) */
  onTop?: (e: KeyboardEvent) => boolean
  onClose: () => void
  children: ReactNode
}

/** open ModalShells, oldest first */
const OPEN: object[] = []
/** A pop-up that isn't built on ModalShell (it handles its own Esc) still joins the stack,
 *  so the pop-up underneath doesn't think it is on top and close too. */
export function useModalLayer() {
  useEffect(() => {
    const me = {}
    OPEN.push(me)
    return () => { OPEN.splice(OPEN.indexOf(me), 1) }
  }, [])
}

export default function ModalShell({
  title,
  subtitle,
  headerRight,
  footer,
  width = 560,
  heightClass = '',
  maxHeightClass = 'max-h-full',
  paddingClass = 'p-[24px]',
  gapClass = 'gap-[24px]',
  zClass = '',
  fits,
  onTop,
  onClose,
  children,
}: ModalShellProps) {
  const [closing, close] = useExit(onClose)
  const { hidden, gliding } = useStage()
  const closeRef = useRef(close)
  closeRef.current = close
  useTopKeys(!!onTop, e => { if (e.key !== 'Escape') return onTop!(e); close(); return true })

  useEffect(() => {
    // only the top-most pop-up answers Esc (a calendar opened from a pop-up closes alone)
    const me = {}
    OPEN.push(me)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && OPEN[OPEN.length - 1] === me && !document.querySelector('[data-menu]')) { // an open list closes first
        e.preventDefault()
        e.stopPropagation()
        closeRef.current()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => { window.removeEventListener('keydown', onKey, true); OPEN.splice(OPEN.indexOf(me), 1) }
  }, [])

  return (
    <div className={`fixed inset-0 flex items-center justify-center p-[20px] ${zClass || 'z-50'}`}
      style={hidden || gliding ? { paddingBottom: 20 + hidden, transition: `padding ${GLIDE}` } : undefined}>
      <div className={closing ? 'fade-out' : ''}>
        <Overlay onClick={close} />
      </div>
      <div
        role="dialog"
        aria-modal="true"
        style={{ width, maxWidth: 'calc(100% - 32px)' }}
        className={`relative z-10 bg-surface flex flex-col ${gapClass} ${paddingClass} rounded-[28px] shadow-[0_24px_60px_--alpha(var(--color-black)/20%)] overflow-hidden ${heightClass} ${maxHeightClass || 'max-h-full'} ${closing ? 'pop-out' : 'pop-in'}`}
      >
        <div className="flex items-start gap-[8px] w-full shrink-0">
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <h2 className="font-medium text-heading-h2 text-primary leading-[1.15] tracking-[-0.4px]">
              {title}
            </h2>
            {subtitle && (
              <p className="font-normal text-body-small-plus text-tertiary leading-[1.25] tracking-[-0.14px]">
                {subtitle}
              </p>
            )}
          </div>
          {headerRight}
          <CloseButton onClick={close} />
        </div>

        <div className={`flex flex-1 flex-col min-h-0 w-full ${fits ? '' : 'overflow-y-auto slim-scrollbar edge-bar'}`}>
          <SheetButtons>{children}</SheetButtons>
        </div>

        {footer && <div className="shrink-0 w-full"><SheetButtons>{footer}</SheetButtons></div>}
      </div>
    </div>
  )
}

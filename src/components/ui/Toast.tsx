// PG/Toast (Figma 3554:28911): white card, 1px black border, hard 2×3 shadow, icon + title/detail + close icon.
// Always bottom-left of the content area (just right of the sidebar, 24px up); className only adds to that.
// Auto-dismisses after 3s (5s when it has an action) per the component's usage notes; Figma shows no progress bar.
import { useEffect, useRef, type ReactNode } from 'react'

const ICONS = {
  success: '/figma/af17cdd6-8a04-41a3-a125-b38da07da3ea.svg', // pg-icon/checkmark-circle-02
}
/** a toast's text, handed up when the screen that raised it closes */
export type ToastNote = { title: string; detail: string; icon?: string }

const CLOSE = '/figma/294c37a8-f37f-46d3-9ebd-883e6f5ffc72.svg' // pg-icon/cancel-01

export default function Toast({ title, detail, tone = 'success', icon, art, onClose, autoDismissMs = 3000, action, className, style }: {
  title: string; detail?: ReactNode; tone?: keyof typeof ICONS; icon?: string; onClose: () => void
  /** a drawing instead of the icon */
  art?: ReactNode
  autoDismissMs?: number | null; action?: ReactNode; className?: string; style?: React.CSSProperties
}) {
  const close = useRef(onClose)
  close.current = onClose
  const hasAction = !!action
  useEffect(() => {
    if (!autoDismissMs) return
    const t = setTimeout(() => close.current(), hasAction ? Math.max(autoDismissMs, 5000) : autoDismissMs)
    return () => clearTimeout(t)
  }, [autoDismissMs, hasAction])
  return (
    <div role="status" style={style}
      className={`pop-in absolute bottom-[24px] left-[var(--content-left,298px)] z-[60] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] flex w-[400px] items-center gap-[12px] rounded-[20px] border border-black bg-surface py-[16px] pr-[12px] pl-[16px] drop-shadow-[2px_3px_0px_black] ${className ?? ''}`}>
      {art ?? <img alt="" src={icon ?? ICONS[tone]} className="block size-[24px] shrink-0" />}
      <div className="flex min-w-px flex-1 flex-col gap-[2px] leading-[normal]">
        <p className="w-full text-body-large font-medium text-ink">{title}</p>
        {detail && <div className="w-full text-body-small text-neutral-630">{detail}</div>}
      </div>
      {action}
      <button type="button" onClick={onClose} aria-label="Dismiss" className="flex shrink-0 p-[2px]">
        <img alt="" src={CLOSE} className="block size-[20px]" />
      </button>
    </div>
  )
}

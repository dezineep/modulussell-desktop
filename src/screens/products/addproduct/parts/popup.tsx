// Stacked pop-up shell (Figma "Pop-up · Apply MRP" / "Delete 3 variants?"): rendered at Stage level with its own
// 60% overlay, white r28 p28 card, header + close, body, separator, footer (Esc hint left, actions right).
import { useEffect, useRef, type ReactNode } from 'react'
import UiCloseButton from '../../../../components/ui/CloseButton'
import { useExit } from '../../../../components/ui/useExit'
import { FrameBox, StagePortal } from '../../../../nav'
import Overlay from '../../../../components/ui/Overlay'
import PopupFooter from '../../../../components/ui/PopupFooter'

const imgClose = '/figma/2f79f860-6472-440a-a695-efda28aedefd.svg'

/** Close (Esc) — lavender 60×42 pill with the close icon. Used by the modal header and pop-ups. */
export function CloseButton({ onClick }: { onClick: () => void }) {
  return <UiCloseButton onClick={onClick} />
}

export { useExit } from '../../../../components/ui/useExit'

export function Popup({ x, y, width, title, subtitle, onClose, children, actions }: {
  x: number; y: number; width: number; title: ReactNode; subtitle?: ReactNode; onClose: () => void; children: ReactNode; actions: ReactNode
}) {
  const [closing, close] = useExit(onClose)
  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); closeRef.current() } }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])
  return (
    <StagePortal>
      <div className="absolute inset-0">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox>
        <div className={`absolute bg-white flex flex-col gap-[24px] overflow-clip p-[28px] rounded-[28px] ${closing ? 'pop-out' : 'pop-in'}`} style={{ left: x, top: y, width }}>
          <div className="flex gap-[12px] items-center w-full">
            <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[1.1] whitespace-nowrap">
              <p className="font-medium text-[20px] text-black tracking-[-0.4px]">{title}</p>
              {subtitle && <p className="font-normal text-[#777] text-[12px] tracking-[-0.24px]">{subtitle}</p>}
            </div>
            <CloseButton onClick={close} />
          </div>
          {children}
          <PopupFooter hints={[{ k: 'Esc', label: 'Cancel' }]} actions={actions} />
        </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}

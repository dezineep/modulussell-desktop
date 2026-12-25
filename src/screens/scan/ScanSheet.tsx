// Bottom sheet of the scanner page. It stays above the iPhone keyboard, which covers the bottom of the page instead of
// making it shorter.
import { useEffect, useState, type ReactNode } from 'react'
import CloseButton from '../../components/ui/CloseButton'

function useKeyboard() {
  const [height, setHeight] = useState(0)
  useEffect(() => {
    const v = window.visualViewport
    if (!v) return
    const read = () => setHeight(Math.max(0, Math.round(window.innerHeight - v.height - v.offsetTop)))
    read()
    v.addEventListener('resize', read); v.addEventListener('scroll', read)
    return () => { v.removeEventListener('resize', read); v.removeEventListener('scroll', read) }
  }, [])
  return height
}

export default function ScanSheet({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose: () => void; children: ReactNode }) {
  const keyboard = useKeyboard()
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-end" style={{ paddingBottom: keyboard }}>
      <button type="button" aria-label="Close" onClick={onClose} className="fade-in absolute inset-0 bg-black/60" />
      <div role="dialog" aria-modal aria-label={title}
        className="pop-in relative mx-auto flex w-full max-w-[480px] flex-col gap-[16px] rounded-t-[24px] bg-surface px-[16px] pt-[16px] pb-[max(16px,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-[8px]">
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <h2 className="m-0 text-heading-h2 font-medium leading-[1.2] tracking-[-0.4px] text-ink">{title}</h2>
            <p className="m-0 text-body-small leading-[1.4] text-tertiary">{subtitle}</p>
          </div>
          <CloseButton onClick={onClose} />
        </div>
        {children}
      </div>
    </div>
  )
}

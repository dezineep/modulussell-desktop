// 06e · Snack bar · Receipts downloaded (Figma 3436:60273): floating pill centred on the content column
// (frame x = 50% + 137.5), 40px above the bottom. "Open" carries the auto-dismiss ring from Figma.
import { useEffect, useRef } from 'react'
import { ICON } from './assets'

export default function ReceiptsSnackBar({ ids, onClose, autoDismissMs = 4000 }: { ids: string[]; onClose: () => void; autoDismissMs?: number }) {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const t = setTimeout(() => close.current(), autoDismissMs)
    return () => clearTimeout(t)
  }, [autoDismissMs])

  const n = ids.length
  const file = `Receipt${n === 1 ? '' : 's'}_${ids.map(id => id.replace('#', '')).join('_')}.pdf`
  return (
    <div role="status"
      className="pop-in absolute bottom-[40px] left-[calc(50%+137.5px)] -translate-x-1/2 bg-surface border border-black drop-shadow-[2px_3px_0px_black] flex items-center p-[16px] rounded-[50px]">
      <div className="flex gap-[8px] items-center">
        <img alt="" className="block size-[24px] shrink-0" src={ICON.snackDownload} />
        <p className="font-medium leading-[1.2] text-body-large text-ink tracking-[-0.48px] whitespace-nowrap">
          {n} receipt{n === 1 ? '' : 's'} downloaded · {file}
        </p>
      </div>
      <button onClick={onClose} className="relative h-[25px] w-[46px] shrink-0">
        <span className="absolute inset-0 border-3 border-neutral-240 rounded-[26px]" />
        <img alt="" className="absolute block left-[14.5px] top-[-1.5px] h-[28px] w-[33px] max-w-none" src={ICON.snackRing} />
        <span className="absolute left-[8px] top-[6px] font-medium leading-[1.1] text-brand text-body-small tracking-[-0.12px] whitespace-nowrap">Open</span>
      </button>
    </div>
  )
}

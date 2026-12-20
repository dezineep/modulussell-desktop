// Round icon button: the lavender 42px pill used in pop-up headers and cards (Close, More, Copy…), with an optional key cap.
import type { ReactNode } from 'react'
import Kbd from './Kbd'

export default function IconButton({ label, icon, onClick, keys, tint = 0.1, danger }: {
  label: string
  /** an image path or an inline svg */
  icon: string | ReactNode
  onClick?: () => void
  keys?: string
  tint?: number
  /** red warning pill (Cancel order) */
  danger?: boolean
}) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} style={{ background: danger ? 'rgba(217,45,32,0.1)' : `rgba(38,31,142,${tint})` }}
      className={`press flex h-[42px] shrink-0 items-center justify-center gap-[8px] rounded-[50px] transition-[filter] hover:brightness-95 ${keys ? 'px-[16px]' : 'w-[42px]'}`}>
      {typeof icon === 'string' ? <img alt="" className="block size-[20px]" src={icon} /> : icon}
      {keys && <Kbd>{keys}</Kbd>}
    </button>
  )
}

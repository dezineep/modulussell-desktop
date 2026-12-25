// Nothing here yet: drawing, title, one line and the button that adds the first one. Every page and card uses this one,
// in place of an empty table or a row of zeros.
import type { ReactNode } from 'react'

export default function EmptyState({ art, title, text, note, inCard, children }: {
  /** 260 × 180, from EmptyArt */
  art: ReactNode; title: string; text: string
  /** small line under the button */
  note?: string
  /** inside a card: centred in the room it has */
  inCard?: boolean
  /** the button */
  children?: ReactNode
}) {
  return (
    <div className={`flex w-full flex-col items-center gap-[8px] text-center animate-[fadeIn_220ms_ease-out] ${inCard ? 'min-h-0 flex-1 justify-center' : 'px-[16px] pb-[32px] pt-[56px]'}`}>
      {art}
      <p className="text-heading-h3 font-medium leading-[1.2] text-ink">{title}</p>
      <p className="w-[300px] text-body-small leading-[17px] text-neutral-630">{text}</p>
      {children && <div className="flex items-center gap-[8px] pt-[8px]">{children}</div>}
      {note && <p className="text-body-small leading-[17px] text-muted">{note}</p>}
    </div>
  )
}

// The one product photo card: Products grid, New Order grid and the offer item picker.
// Photo on top (slots in its corners), then name, price with a muted line, and tags.
// `framed`: bordered 4:3 tile that turns lavender when highlighted (New Order); otherwise a square photo with plain text below, ringed in navy when highlighted.
import type { ReactNode } from 'react'

export default function ProductCard({ img, name, price, meta, tags, title, topLeft, topRight, bottom, framed, active, onClick, onHover }: {
  img?: string | null
  name: string
  price: ReactNode
  /** muted line: beside the price when framed, under it otherwise */
  meta?: ReactNode
  tags?: ReactNode
  /** replaces the name line (New Order shows the options there once a product is picked) */
  title?: ReactNode
  topLeft?: ReactNode
  topRight?: ReactNode
  /** controls along the bottom of the photo */
  bottom?: ReactNode
  framed?: boolean
  /** highlighted by the arrow keys */
  active?: boolean
  onClick?: () => void
  onHover?: () => void
}) {
  // controls on the photo never trigger the card's own click
  const slot = (pos: string, node: ReactNode) => node && <div className={`absolute flex ${pos}`} onClick={e => e.stopPropagation()}>{node}</div>
  const frame = framed
    ? `rounded-[16px] p-[8px] ${active ? 'bg-[#eeedfb]' : 'bg-white shadow-[inset_0_0_0_1px_#e4e4e4]'}`
    : ''
  return (
    <div data-hi={active} onClick={onClick} onMouseEnter={onHover}
      className={`group flex min-w-0 flex-col gap-[8px] transition-colors ${onClick ? 'cursor-pointer' : ''} ${frame}`}>
      <div className={`relative w-full ${framed ? 'aspect-[4/3]' : 'aspect-square'}`}>
        <div className={`absolute inset-0 overflow-hidden rounded-[12px] bg-[#f6f6fb] ${framed ? '' : active ? 'border-2 border-[#261f8e]' : 'border border-[#ececf1]'}`}>
          {img && <img alt="" loading="lazy" src={img}
            className={`block size-full object-cover ${framed ? '' : 'transition-transform duration-300 group-hover:scale-[1.04]'}`} />}
        </div>
        {slot('left-[8px] top-[8px]', topLeft)}
        {slot('right-[8px] top-[8px]', topRight)}
        {slot(`bottom-[8px] ${framed ? 'inset-x-0 justify-center' : 'left-[8px]'}`, bottom)}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        {title ?? <p title={name} className="truncate text-[14px] font-medium leading-[17px] text-[#2b2b2b]">{name}</p>}
        <div className={framed ? 'mt-auto flex items-baseline justify-between gap-[8px]' : 'flex flex-col gap-[4px]'}>
          <div className={`shrink-0 whitespace-nowrap font-medium ${framed ? 'text-[14px] leading-[17px] text-[#261f8e]' : 'text-[15px] leading-[18px] text-[#424242]'}`}>{price}</div>
          {meta && <div className="truncate text-[12px] leading-[16px] text-[#737380]">{meta}</div>}
        </div>
      </div>
      {tags && <div className="flex flex-wrap gap-[4px]">{tags}</div>}
    </div>
  )
}

// The one product photo card: Products grid, New Order grid and the offer item picker.
// Photo on top (slots in its corners), then name, price with a muted line, and tags.
// `framed`: bordered 4:3 tile that turns lavender when highlighted (New Order); otherwise a square photo with plain text below, ringed in navy when highlighted.
import ProductPhoto from './ProductPhoto'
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
  /** controls centred along the bottom of the photo */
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
    ? `rounded-[16px] p-[8px] ${active ? 'bg-brand-tint' : 'bg-surface shadow-[inset_0_0_0_1px_var(--color-neutral-200)]'}`
    : ''
  return (
    <div data-hi={active} onClick={onClick} onMouseEnter={onHover}
      className={`group flex min-w-0 flex-col gap-[8px] transition-colors ${onClick ? 'cursor-pointer' : ''} ${frame}`}>
      <div className={`relative w-full ${framed ? 'aspect-[4/3]' : 'aspect-square'}`}>
        <div className={`absolute inset-0 overflow-hidden rounded-[12px] bg-neutral-30 ${framed ? '' : active ? 'border-2 border-brand' : 'border border-neutral-120'}`}>
          <ProductPhoto lazy src={img} className={`size-full ${framed ? '' : 'transition-transform duration-300 group-hover:scale-[1.04]'}`} />
        </div>
        {slot('left-[8px] top-[8px]', topLeft)}
        {slot('right-[8px] top-[8px]', topRight)}
        {slot('inset-x-0 bottom-[8px] justify-center', bottom)}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        {title ?? <p title={name} className="truncate text-body-medium font-medium leading-[17px] text-default">{name}</p>}
        <div className={framed ? 'mt-auto flex items-baseline justify-between gap-[8px]' : 'flex flex-col gap-[4px]'}>
          <div className={`shrink-0 whitespace-nowrap font-medium ${framed ? 'text-body-medium leading-[17px] text-brand' : 'text-body-medium-plus leading-[18px] text-label'}`}>{price}</div>
          {meta && <div className="truncate text-body-small leading-[16px] text-slate-540">{meta}</div>}
        </div>
      </div>
      {tags && <div className="flex flex-wrap gap-[4px]">{tags}</div>}
    </div>
  )
}

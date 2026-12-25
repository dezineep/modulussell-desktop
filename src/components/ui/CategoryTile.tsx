// The one category / sub-category tile for the whole app: picture on top, name below.
// lg = AP/Category Tile (Figma 2991:19000): 89 wide, 70px white circle (#e4e4e4 ring) with a 52px picture.
// sm = the same tile for a narrow side column (New Order sub-categories): 80 wide, 32px picture, no circle;
//      its lavender highlight is the parent's SlidingPill, so it glides from tile to tile; hover only colours the name, as a second box would run into it.
type Props = {
  item: { name: string; img: string }
  size?: 'lg' | 'sm'
  selected?: boolean
  /** tick badge (multi-pick) */ checked?: boolean
  dim?: boolean
  /** SlidingPill value (sm) */ pill?: string
  onClick: () => void
}

export default function CategoryTile({ item, size = 'lg', selected, checked, dim, pill, onClick }: Props) {
  if (size === 'sm')
    return (
      <button type="button" data-pill={pill} aria-pressed={selected} tabIndex={-1} onClick={onClick}
        onMouseDown={e => e.preventDefault() /* the cursor stays where it was, e.g. the search box */}
        className={`group relative flex w-[80px] shrink-0 cursor-pointer flex-col items-center gap-[4px] rounded-[12px] p-[4px] transition-colors duration-200 ${selected ? 'text-brand' : 'text-label hover:text-brand'}`}>
        <img alt="" className="block size-[32px] object-contain transition-transform duration-200 group-hover:scale-[1.06]" src={item.img} />
        <span className={`w-full text-center text-caption-plus leading-[14px] ${selected ? 'font-medium' : ''}`}>{item.name}</span>
      </button>
    )
  return (
    <button onClick={onClick} data-tile aria-pressed={selected}
      className={`group press row-in flex flex-col gap-[8px] items-center rounded-[14px] shrink-0 w-[89px] outline-none ${dim ? 'opacity-50' : ''}`}>
      <div className={`relative flex items-center justify-center rounded-full shrink-0 size-[70px] border transition-colors duration-200 group-focus-visible:border-2 group-focus-visible:border-brand group-focus-visible:bg-brand-tint ${
        selected ? 'bg-brand-tint border-brand' : 'bg-surface border-default group-hover:border-brand group-hover:bg-brand/4'}`}>
        <img alt="" className="block object-contain shrink-0 size-[52px] transition-transform duration-200 group-hover:scale-[1.06]" src={item.img} />
        {checked && (
          <span className="absolute -right-[4px] -top-[4px] flex size-[24px] items-center justify-center rounded-full border-2 border-surface bg-brand">
            <svg viewBox="0 0 24 24" className="size-[14px]" fill="none" stroke="white" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
        )}
      </div>
      <p className={`font-medium leading-[1.2] text-body-small text-center w-full ${selected ? 'text-brand' : 'text-label'}`}>{item.name}</p>
    </button>
  )
}

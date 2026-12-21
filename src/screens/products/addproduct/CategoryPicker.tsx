// Add product › Basic details › Category picker, stacked over the Add product modal.
// 1a Select category (Figma 3812:85068) → 1b Select sub-category (3812:87652). Both 880 × 760 at 280,136.
import BackButton from '../../../components/ui/BackButton'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { SearchField } from '../../../components/ui/Field'
import { FrameBox, StagePortal } from '../../../nav'
import Overlay from '../../../components/ui/Overlay'
import Button from '../../../components/ui/Button'
import PopupFooter from '../../../components/ui/PopupFooter'
import { useExit } from '../../../components/ui/useExit'
import CloseButton from '../../../components/ui/CloseButton'


type Sub = { name: string; img: string }
type Category = { name: string; img: string; subs: Sub[] }
type Group = { name: string; cats: Category[] }

const cat = (name: string, img: string, subs: (string | Sub)[]): Category =>
  ({ name, img, subs: subs.map(s => (typeof s === 'string' ? { name: s, img } : s)) })
const f = (n: string) => `/figma/${n}.png`

/** Categories for this store type (Figma grouping: Dairy Products · Frozen Foods · Dry Fruits & Spices). */
const GROUPS: Group[] = [
  { name: 'Dairy Products', cats: [
    cat('Dairy, Bread & Eggs', f('cat-dairy-bread-eggs'), ['Milk', { name: 'Curd & Yogurt', img: f('sub-curd') }, { name: 'Paneer & Tofu', img: f('sub-paneer') },
      { name: 'Cheese', img: f('sub-cheese') }, { name: 'Butter & Spreads', img: f('sub-butter') }, { name: 'Eggs', img: f('sub-eggs') }, { name: 'Bread & Pav', img: f('sub-bread') }]),
    cat('Ghee, Cream & Khoa', f('cat-ghee'), ['Desi Ghee', 'Fresh Cream', 'Khoa & Mawa', 'Malai']),
    cat('Dairy Drinks', f('cat-dairy-drinks'), ['Flavoured Milk', 'Lassi & Chaas', 'Milkshakes', 'Protein Shakes']),
    cat('Ice Creams & Desserts', f('cat-ice-creams'), ['Cones & Cups', 'Family Packs', 'Kulfi', 'Desserts']),
    cat('Sweets & Chocolates', f('cat-sweets'), ['Indian Sweets', 'Chocolates', 'Candies', 'Gift Packs']),
    cat('Bakery & Biscuits', f('cat-bakery'), ['Cookies', 'Cream Biscuits', 'Rusk & Toast', 'Cakes & Muffins']),
  ] },
  { name: 'Frozen Foods', cats: [
    cat('Instant Food', f('cat-instant'), ['Noodles', 'Pasta', 'Soups', 'Ready Meals']),
    cat('Frozen Veg & Breads', f('cat-frozen-veg'), ['Frozen Peas & Corn', 'Mixed Veg', 'Parathas', 'Frozen Snacks']),
    cat('Ready to Cook', f('cat-ready-to-cook'), ['Kebabs & Tikkas', 'Marinated Meat', 'Batters', 'Momos']),
  ] },
  { name: 'Dry Fruits & Spices', cats: [
    cat('Dry Fruits & Nuts', f('cat-dry-fruits'), ['Almonds', 'Cashews', 'Raisins', 'Dates', 'Mixed Nuts']),
    cat('Spices & Masalas', f('cat-spices'), ['Whole Spices', 'Powdered Spices', 'Blended Masalas', 'Salt & Sugar']),
    cat('Gift Boxes', f('cat-gift-boxes'), ['Dry Fruit Boxes', 'Festive Hampers', 'Sweet Boxes']),
  ] },
]

const match = (q: string) => (s: { name: string }) => s.name.toLowerCase().includes(q.trim().toLowerCase())

/** AP/Category Tile (Figma 2991:19000): 89 wide, 70px white circle (#e4e4e4 ring) holding a 52px image, 12px label.
 *  Selected = navy ring + lavender circle. */
export function Tile({ item, selected, checked, dim, onClick }: { item: Sub; selected?: boolean; /** tick badge (multi-pick) */ checked?: boolean; dim?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} data-tile aria-pressed={selected}
      className={`group press row-in flex flex-col gap-[8px] items-center rounded-[14px] shrink-0 w-[89px] outline-none ${dim ? 'opacity-50' : ''}`}>
      <div className={`relative flex items-center justify-center rounded-full shrink-0 size-[70px] border transition-colors duration-200 group-focus-visible:border-2 group-focus-visible:border-[#261f8e] group-focus-visible:bg-[#eeedfb] ${
        selected ? 'bg-[#eeedfb] border-[#261f8e]' : 'bg-white border-[#e4e4e4] group-hover:border-[#261f8e] group-hover:bg-[rgba(38,31,142,0.04)]'}`}>
        <img alt="" className="block object-contain shrink-0 size-[52px] transition-transform duration-200 group-hover:scale-[1.06]" src={item.img} />
        {checked && (
          <span className="absolute -right-[4px] -top-[4px] flex size-[24px] items-center justify-center rounded-full border-2 border-white bg-[#261f8e]">
            <svg viewBox="0 0 24 24" className="size-[14px]" fill="none" stroke="white" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
        )}
      </div>
      <p className={`font-medium leading-[1.2] text-[12px] text-center w-full ${selected ? 'text-[#261f8e]' : 'text-[#424242]'}`}>{item.name}</p>
    </button>
  )
}

/** Arrow keys over category Tiles inside `dlg`: ↓ from the search box to the first tile, ← → along, ↑ ↓ by position
 * (↑ from the top row back to search), a letter back to search; the sub-category rail ([data-rail]) when there is one.
 * Shared by Add product › Select category and Products › Filter by category. */
export function moveTileFocus(e: KeyboardEvent, dlg: HTMLElement) {
  const tiles = [...dlg.querySelectorAll<HTMLElement>('[data-tile]')]
  const at = tiles.indexOf(document.activeElement as HTMLElement)
  const search = dlg.querySelector<HTMLInputElement>('input')
  // a letter while a tile has focus goes back to the search box
  if (at >= 0 && e.key.length === 1 && e.key !== ' ') { search?.focus(); return }
  if (!/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return
  // sub-category view: the category rail on the left — ↑ ↓ switch category, → back to the tiles
  const rail = [...dlg.querySelectorAll<HTMLElement>('[data-rail]')]
  const r = rail.indexOf(document.activeElement as HTMLElement)
  if (r >= 0) {
    e.preventDefault(); e.stopPropagation()
    if (e.key === 'ArrowRight') { tiles[0]?.focus(); return }
    const next = rail[e.key === 'ArrowDown' ? Math.min(r + 1, rail.length - 1) : e.key === 'ArrowUp' ? Math.max(r - 1, 0) : r]
    next.click(); next.focus()
    // the new view's search autofocuses: hand focus back to the rail
    setTimeout(() => dlg.querySelector<HTMLElement>('[data-rail][aria-current]')?.focus(), 30); return
  }
  if (!tiles.length) return
  if (at < 0) { if (e.key === 'ArrowDown') { e.preventDefault(); tiles[0].focus() } return }
  e.preventDefault(); e.stopPropagation()
  if (e.key === 'ArrowRight') return tiles[Math.min(at + 1, tiles.length - 1)].focus()
  if (e.key === 'ArrowLeft') {
    // leftmost tile of its row → into the rail (sub-category view), else the tile before
    const prev = tiles[at - 1], firstInRow = !prev || Math.abs(prev.getBoundingClientRect().top - tiles[at].getBoundingClientRect().top) > 8
    const cur = dlg.querySelector<HTMLElement>('[data-rail][aria-current]')
    return firstInRow && cur ? cur.focus() : prev?.focus()
  }
  // ↑ ↓ by position: nearest row above / below, then the closest tile across
  const box = (el: HTMLElement) => el.getBoundingClientRect()
  const me = box(tiles[at]), cx = me.left + me.width / 2, down = e.key === 'ArrowDown'
  const others = tiles.filter(el => (down ? box(el).top > me.bottom - 4 : box(el).bottom < me.top + 4))
  if (!others.length) { if (!down) search?.focus(); return }
  const rowY = down ? Math.min(...others.map(el => box(el).top)) : Math.max(...others.map(el => box(el).top))
  const row = others.filter(el => Math.abs(box(el).top - rowY) < 8)
  row.sort((a, b) => Math.abs(box(a).left + box(a).width / 2 - cx) - Math.abs(box(b).left + box(b).width / 2 - cx))[0].focus()
}

/** Search box (Figma "Search": r20, px16 py14, 20px icon). Enter picks the first match. */
function Search({ value, onChange, placeholder, onEnter }: { value: string; onChange: (v: string) => void; placeholder: string; onEnter: () => void }) {
  return <SearchField size="popup" autoFocus value={value} onChange={onChange} placeholder={placeholder} onEnter={onEnter} />
}

function GroupBlock({ g, q, selected, onPick }: { g: Group; q: string; selected?: string; onPick: (c: Category) => void }) {
  const cats = g.cats.filter(match(q))
  if (!cats.length) return null
  return (
    <div className="flex flex-col gap-[4px] items-start min-w-0 w-full">
      <div className="flex items-start leading-[1.2] text-[12px] w-full">
        <p className="flex-1 min-w-0 font-medium text-black">{g.name}</p>
        <p className="font-normal text-[#8a8989] whitespace-nowrap">{cats.length} categories</p>
      </div>
      <div className="flex flex-wrap gap-[8px] items-start w-full">
        {cats.map(c => <Tile key={c.name} item={c} selected={c.name === selected} onClick={() => onPick(c)} />)}
      </div>
    </div>
  )
}

function Header({ title, subtitle, onBack, onClose }: { title: string; subtitle: string; onBack?: () => void; onClose: () => void }) {
  return (
    <div className="flex gap-[12px] items-center shrink-0 w-full">
      {onBack && (
        <BackButton onClick={onBack} label="All categories" />
      )}
      <div key={title} className="fade-in flex flex-1 flex-col gap-[4px] min-w-0 leading-[1.1] whitespace-nowrap">
        <p className="font-medium text-[20px] text-black tracking-[-0.4px] truncate">{title}</p>
        <p className="font-normal text-[#777] text-[12px] tracking-[-0.24px]">{subtitle}</p>
      </div>
      <CloseButton onClick={onClose} />
    </div>
  )
}

/** 1a · Select category */
function SelectCategory({ selected, onPick, onClose }: { selected?: string; onPick: (c: Category) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [dairy, frozen, dry] = GROUPS
  const first = () => { const c = GROUPS.flatMap(g => g.cats).find(match(q)); if (c) onPick(c) }
  return (
    <>
      <Header title="Select Category" subtitle="For your store · pick one to see its sub-categories" onClose={onClose} />
      <div className="flex flex-1 flex-col gap-[24px] items-start min-h-0 overflow-y-auto slim-scrollbar w-full">
        <Search value={q} onChange={setQ} placeholder="Search categories" onEnter={first} />
        <GroupBlock g={dairy} q={q} selected={selected} onPick={onPick} />
        <div className="flex gap-[32px] items-start w-full empty:hidden [&>*]:flex-1">
          <GroupBlock g={frozen} q={q} selected={selected} onPick={onPick} />
          <GroupBlock g={dry} q={q} selected={selected} onPick={onPick} />
        </div>
        <div className="flex justify-center w-full">
          <button className="font-medium leading-[1.2] text-[#261f8e] text-[13px] underline whitespace-nowrap hover:opacity-80">Not here? Browse all store types</button>
        </div>
      </div>
      <PopupFooter divider={false} hints={[{ k: 'Esc', label: 'Close' }, { k: ['↑', '↓', '←', '→'], label: 'Move' }, { k: 'Enter', label: 'Open category' }]} />
    </>
  )
}

/** 1b · Select sub-category: category rail (248w) + sub-category grid */
function SelectSub({ c, onSwitch, onBack, onDone, onClose }: {
  c: Category; onSwitch: (c: Category) => void; onBack: () => void; onDone: (sub?: string) => void; onClose: () => void
}) {
  const [q, setQ] = useState('')
  const subs = c.subs.filter(match(q))
  const railRef = useRef<HTMLDivElement>(null)
  // keep the chosen category in view in the rail
  useEffect(() => { railRef.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }) }, [])
  return (
    <>
      <Header title={c.name} subtitle={`Pick a sub-category · ${c.subs.length}`} onBack={onBack} onClose={onClose} />
      <div className="flex flex-1 gap-[24px] items-start min-h-0 w-full">
        <div ref={railRef} className="border-r border-[#e6e6e6] flex flex-col gap-[4px] h-full items-start overflow-y-auto slim-scrollbar pr-[16px] shrink-0 w-[248px]">
          {GROUPS.map((g, i) => (
            <div key={g.name} className="contents">
              {i > 0 && <div className="h-[8px] shrink-0" />}
              <p className="font-medium leading-[normal] text-[#737380] text-[12px] whitespace-nowrap">{g.name}</p>
              {g.cats.map(x => {
                const on = x.name === c.name
                return (
                  <button key={x.name} data-rail onClick={() => { setQ(''); onSwitch(x) }} aria-current={on || undefined}
                    className={`flex gap-[8px] items-center px-[8px] py-[4px] rounded-[12px] shrink-0 w-full text-left outline-none focus-visible:shadow-[inset_0_0_0_2px_#261f8e] transition-colors duration-200 ${on ? 'bg-[#eeedfb]' : 'hover:bg-[rgba(38,31,142,0.04)]'}`}>
                    <img alt="" className="block object-contain shrink-0 size-[32px]" src={x.img} />
                    <p className={`flex-1 min-w-0 font-medium leading-[normal] text-[14px] transition-colors duration-200 ${on ? 'text-[#261f8e]' : 'text-[#424242]'}`}>{x.name}</p>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-[24px] h-full items-start min-w-0 overflow-y-auto slim-scrollbar">
          <Search key={"q-" + c.name} value={q} onChange={setQ} placeholder={`Search in ${c.name}`} onEnter={() => subs[0] && onDone(subs[0].name)} />
          <div key={"g-" + c.name} className="flex flex-wrap gap-x-[8px] gap-y-[16px] items-start w-full">
            {subs.map(s => <Tile key={s.name} item={s} onClick={() => onDone(s.name)} />)}
            {!subs.length && <p className="fade-in font-normal text-[#8a8989] text-[13px]">No sub-category matches “{q}”</p>}
          </div>
        </div>
      </div>
      <PopupFooter divider={false} hints={[{ k: 'Esc', label: 'Close' }, { k: ['↑', '↓', '←', '→'], label: 'Move' }, { k: 'Enter', label: 'Select' }]}
        actions={<Button size="md" variant="secondary" onClick={() => onDone()}>Skip &amp; Add Just {c.name}</Button>} />
    </>
  )
}

/** Value written back to the Category field: "<Category> › <Sub>" or just "<Category>". */
export default function CategoryPicker({ value, onPick, onClose }: { value?: string; onPick: (v: string) => void; onClose: () => void }) {
  const [closing, close] = useExit(onClose)
  const all = GROUPS.flatMap(g => g.cats)
  const [open, setOpen] = useState<Category | null>(null)
  const openRef = useRef(open)
  openRef.current = open
  const [dir, setDir] = useState(1) // slide direction between 1a and 1b
  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      // Esc in a sub-category list goes back to all categories first (the back arrow shows Esc)
      if (e.key === 'Escape') { e.stopPropagation(); if (openRef.current) go(null); else closeRef.current(); return }
      const dlg = document.querySelector<HTMLElement>('[data-catpicker]')
      if (!dlg || e.altKey || e.ctrlKey || e.metaKey) return
      moveTileFocus(e, dlg)
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])
  const current = value?.split(' › ')[0]
  const go = (c: Category | null) => { setDir(c ? 1 : -1); setOpen(c) }
  const done = (sub?: string) => { if (open) onPick(sub ? `${open.name} › ${sub}` : open.name); close() }
  return (
    <StagePortal>
      <div className="absolute inset-0">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox>
          <div role="dialog" aria-modal data-catpicker aria-label={open ? open.name : 'Select Category'}
            className={`absolute left-[280px] top-[136px] w-[880px] h-[760px] bg-white overflow-clip p-[24px] rounded-[28px] ${closing ? 'pop-out' : 'pop-in'}`}>
            <div key={open ? 'sub' : 'cat'} style={{ '--tab-dy': `${dir * 14}px` } as CSSProperties}
              className="tab-in flex flex-col gap-[24px] h-full items-start w-full">
              {open
                ? <SelectSub c={open} onSwitch={setOpen} onBack={() => go(null)} onDone={done} onClose={close} />
                : <SelectCategory selected={current && all.some(c => c.name === current) ? current : undefined} onPick={go} onClose={close} />}
            </div>
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}

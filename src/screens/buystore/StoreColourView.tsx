// Store colour (mobile Figma 2241:7794 + 2241:7943) as a full page: colours on the left, the owner's own store on a phone on the right,
// repainted while they choose. Nothing changes for customers until Save.
import { useUnsaved } from '../../components/ui/discardGuard'
import { useRef, useState, type KeyboardEvent } from 'react'
import { colourName, isTooLight, STORE_COLOURS, storeShades, storeTheme } from '../../data/storeTheme'
import Button from '../../components/ui/Button'
import type { BuyOrder } from '../orders/buyOrders'
import TabSwitcher from '../../components/ui/TabSwitcher'
import { useKeys } from '../newbill/parts'
import SubHeader from '../settings/SubHeader'
import { useActiveStore } from '../../data/activeStore'
import { setStoreColour, useStoreColour } from '../../data/storeColour'
import ColourPicker from './ColourPicker'
import { StorePhone, STORE_PAGES, type StorePage } from './StorePhone'

const COLS = 8
const RAINBOW = 'conic-gradient(#ff3b30,#ff9500,#ffcc00,#34c759,#00c7be,#007aff,#5856d6,#af52de,#ff3b30)'
const H3 = 'text-body-medium font-medium leading-[1.2] text-secondary'

export default function StoreColourView({ onBack, onSaved, onOrder }: { onBack: () => void; onSaved: (name: string) => void; onOrder: (o: BuyOrder) => void }) {
  const { id } = useActiveStore()
  const saved = useStoreColour()
  const [colour, setColour] = useState(saved)
  const [start, setStart] = useState<{ page: StorePage }>({ page: 'Store home' })
  const [page, setPage] = useState(start.page)
  const [picking, setPicking] = useState(false)
  const grid = useRef<HTMLDivElement>(null)
  // the last tile is the owner's own colour: a rainbow until they make one
  const own = !STORE_COLOURS.some(c => c.hex === colour)
  const [mine, setMine] = useState(own ? colour : undefined)
  const makeOwn = (hex: string) => { setColour(hex); if (!STORE_COLOURS.some(c => c.hex === hex)) setMine(hex) }
  const tiles = [...STORE_COLOURS, { name: 'Your own', hex: mine }]
  const at = own ? STORE_COLOURS.length : STORE_COLOURS.findIndex(c => c.hex === colour)
  const changed = colour !== saved
  useUnsaved(colour)

  const save = () => { if (!changed) return; setStoreColour(id, colour); onSaved(colourName(colour)); onBack() }
  useKeys({ 'Ctrl+s': e => { e.preventDefault(); if (!picking) save() } })

  const move = (e: KeyboardEvent) => {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS }[e.key]
    if (!d) return
    e.preventDefault()
    const i = [...grid.current!.children].indexOf(document.activeElement!), next = tiles[i + d]
    if (next) { if (next.hex) setColour(next.hex); (grid.current!.children[i + d] as HTMLElement).focus() }
  }

  return (
    // the phone runs the full height of the page, beside the heading, so it shows at a real phone's size
    <div className="flex h-full w-full gap-[32px]">
      <div className="flex min-w-0 flex-1 flex-col items-start gap-[24px]">
        <SubHeader title="Store colour" subtitle="Used on buttons, icons and price tags in your BUY store" onBack={onBack}
          action={<Button size="md" keys="Ctrl S" disabled={!changed} onClick={save}>Save colour</Button>} />
        <div className="slim-scrollbar -ml-[16px] flex min-h-0 w-[calc(100%+16px)] flex-1 flex-col gap-[24px] overflow-y-auto px-[16px]">
          <section className="flex flex-col gap-[16px]">
            <h3 className={H3}>Pick a colour</h3>
            <div ref={grid} role="radiogroup" aria-label="Pick a colour" onKeyDown={move} className="grid grid-cols-8 gap-x-[8px] gap-y-[16px]">
              {tiles.map((c, i) => {
                const on = i === at
                return (
                  <button key={c.name} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} autoFocus={on} onClick={() => (i === STORE_COLOURS.length ? setPicking(true) : setColour(c.hex!))}
                    className="group flex flex-col items-center gap-[8px] outline-none">
                    <span className={`flex size-[72px] items-center justify-center rounded-full border-2 p-[4px] transition-colors duration-150 ${on ? 'border-brand' : 'border-transparent group-hover:border-neutral-300 group-focus-visible:border-brand'}`}>
                      <span className="flex size-full items-center justify-center rounded-full" style={{ background: c.hex ?? RAINBOW }}>
                        {on && <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" className="check-in"><path d="M4.5 10.5 8.3 14l7.2-8" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                      </span>
                    </span>
                    <span className={`text-body-small leading-[1.2] ${on ? 'font-medium text-brand' : 'text-secondary'}`}>{c.name}</span>
                  </button>
                )
              })}
            </div>
          </section>
          <section className="flex flex-col gap-[16px]">
            <h3 className={H3}>Shades made from this colour</h3>
            <div className="flex h-[72px] w-full overflow-hidden rounded-[16px]">{storeShades(colour).map((s, i) => <span key={i} className="flex-1 transition-colors duration-200" style={{ background: s }} />)}</div>
            <p className="flex items-center gap-[8px] text-body-small leading-[1.4] text-secondary">
              {isTooLight(colour) && <span className="size-[16px] shrink-0 rounded-full" style={{ background: storeTheme(colour).main }} />}
              {isTooLight(colour) ? 'This colour is light, so buttons use this deeper shade to keep the text easy to read' : 'Your BUY store and everything marked BUY in Sell will use these'}
            </p>
          </section>
        </div>
      </div>
      <div className="flex w-[352px] shrink-0 flex-col gap-[16px]">
        <TabSwitcher tabs={STORE_PAGES} value={page} onChange={p => { setPage(p); setStart({ page: p }) }} />
        <StorePhone colour={colour} start={start} onPage={setPage} onOrder={onOrder} />
      </div>
      {picking && <ColourPicker start={mine ?? colour} onUse={makeOwn} onClose={() => setPicking(false)} />}
    </div>
  )
}

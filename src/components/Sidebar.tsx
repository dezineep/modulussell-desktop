// Web/Sidebar (Figma 3258:67423) — 258 × 1000 white card, r20, 10% black stroke. One component for every screen:
// the active tab follows the current route, and the active item shows the same outline icon in the tone colour.
// Items follow Web/Nav Item (3118:19782): Default / Hover / Active × tone Sell (navy) / BUY (maroon).
import { openDirect } from '../screens/newbill/direct'
import { useEffect, useState } from 'react'
import { StagePortal, useNav, useStage } from '../nav'
import StoreSwitcherModal, { useActiveStore } from './StoreSwitcherModal'
import { STORES } from '../data/stores'
import { SlidingPill, useSlidingPill } from './ui/SlidingPill'
import { setSidebarCollapsed, useSidebarCollapsed } from './sidebarState'
import Toast from './ui/Toast'
import { openSettingsAt } from '../screens/settings/settingsState'
import { macKeys } from './platform'
import SellLogo from './SellLogo'
import Kbd, { NavyKeys } from './ui/Kbd'

const A = {
  collapse: "/figma/1c769abd-d9eb-49fe-8c1e-080320981b62.svg",
  add: "/figma/c3f8e3af-2e44-40f9-878f-557a7aa4deac.svg",
  liveDot: "/figma/b592f815-9d1d-4fce-9d8d-652092ae1a71.svg",
  store: "/figma/e8b48204-8e94-4803-ab89-798908c16a53.png",
  buyA: "/figma/c04423fe-0b8f-4b90-8940-5b3f97677c3a.svg",
  buyB: "/figma/73c45f63-71a1-43f0-9527-6e2b48b74bda.svg",
  buyFrame: "/figma/5809b12b-2bd3-4625-8cf1-7d08a84e044c.svg",
  buyDot: "/figma/13882c80-4425-423d-b85b-c2b24b633c7f.svg",
  // rail (Figma 3811:102369): compact SELL mark, and the expand arrow it morphs into on hover (3811:102830)
  railLogoA: '/figma/rail-logo-a.svg',
  railLogoB: '/figma/rail-logo-b.svg',
  expand: '/figma/rail-expand.svg',
  // hg-icon/add-01 (Figma 3239:34863) in Sell navy — the hover "+" on addable tabs
  plus: '/figma/hg-add-01-navy.svg',
  quickBill: '/figma/sb-quick-bill.svg',
  scanBarcode: '/figma/sb-barcode.svg',
  railScanBarcode: '/figma/sb-rail-barcode.svg',
  switchStoreIcon: '/figma/sb-store.svg',
  railSwitch: '/figma/hg-arrow-data-transfer-horizontal-white.svg', // Hugeicons arrow-data-transfer-horizontal
  switchDivider: '/figma/sb-divider-switch.svg',
  arrowRightRound: '/figma/prod-arrow-right-round.svg',
}

// one outline icon for every state; Active recolours it to the tone (the old nav-filled glyphs looked distorted)
const ICON = {
  home: '/figma/4f21721b-09b7-4f55-8f54-b60ec8fcf8c4.svg',
  orders: "/figma/62775888-17f8-460c-807f-00fc099f801a.svg",
  products: "/figma/c6204fff-de4a-4006-a5d7-6706dad687bd.svg",
  customers: "/figma/3fd3e62d-356a-48b9-8330-ef5ab6c95593.svg",
  vendors: '/figma/hg-van.svg', // Hugeicons van
  offers: "/figma/4078f76e-57c7-4c2b-84f6-6333d4f3f249.svg",
  expenses: "/figma/a8192740-4545-433a-a81a-a14fc27f6fda.svg",
  reports: "/figma/85d0254f-6277-4935-a548-af5d3c1d9f56.svg",
  buystore: '/figma/3e808b47-b74f-4df9-b976-34e0782babd7.svg',
  delivery: '/figma/25e36835-17aa-46c9-9b89-cfa307fe817f.svg',
  help: '/icons/customer-support.svg',
}

type NavKey = keyof typeof ICON
type Tone = 'sell' | 'buy'
type Item = { key: NavKey; label: string; count?: string; tone?: Tone }

const MENU: Item[] = [
  { key: 'home', label: 'Home' },
  { key: 'orders', label: 'Orders', count: '4' },
  { key: 'products', label: 'Products' },
  { key: 'customers', label: 'Customers' },
  { key: 'vendors', label: 'Vendors' },
  { key: 'offers', label: 'Offers' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'reports', label: 'Reports' },
]
const BUY: Item[] = [
  { key: 'buystore', label: 'BUY Store', count: '2', tone: 'buy' },
]
// Help lives in the top bar only (not in the sidebar, expanded or collapsed)

// Single keys 1–9 open the sidebar pages in order (Home … BUY Store). Digits, not letters: Products / Orders
// already use single letters on their rows. Off while typing, over a pop-up, with a modifier, or on New Order.
const DIGIT_NAV = [...MENU, ...BUY].map(i => i.key)
const digitOf = (k: NavKey) => String(DIGIT_NAV.indexOf(k) + 1)

/** Tabs that show a "+" on hover: it opens that page with its add flow already open. */
const ADD: Partial<Record<NavKey, string>> = {
  products: 'Add product', customers: 'Add customer', vendors: 'Add vendor', offers: 'Add offer', expenses: 'Add expense',
}

const TONE = {
  sell: { ink: '#261f8e', active: 'rgba(38,31,142,0.1)', hover: 'hover:bg-[rgba(38,31,142,0.05)]', text: 'text-[#261f8e]', count: 'bg-[#261f8e]' },
  buy: { ink: '#a52226', active: 'rgba(165,34,38,0.1)', hover: 'hover:bg-[rgba(165,34,38,0.05)]', text: 'text-[#a52226]', count: 'bg-[#a52226]' },
}

/** Outline glyph recoloured to the tone (CSS mask). */
function TintedIcon({ src, color, size = 20 }: { src: string; color: string; size?: number }) {
  const mask = `url("${src}") center / contain no-repeat`
  return <span aria-hidden className="absolute inset-0 block" style={{ width: size, height: size, backgroundColor: color, WebkitMask: mask, mask }} />
}

function NavItem({ item, active, onClick, onAdd }: { item: Item; active: boolean; onClick: () => void; onAdd?: () => void }) {
  const t = TONE[item.tone ?? 'sell']
  const outline = ICON[item.key]
  const addLabel = ADD[item.key]
  const row = (
    <button
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      data-pill={item.key}
      // the active background is the Sidebar's sliding pill; the grey outline cross-fades to the tinted one
      className={`group relative flex gap-[12px] h-[38px] items-center pl-[12px] pr-[8px] rounded-[15px] shrink-0 text-left w-[224px] transition-colors duration-200 ${active ? '' : t.hover}`}
    >
      <span className="relative block shrink-0 size-[20px]">
        <img alt="" className={`absolute inset-0 block size-[20px] transition-opacity duration-300 ${active ? 'opacity-0' : ''}`} src={outline} />
        <span className={`absolute inset-0 transition-opacity duration-300 ${active ? '' : 'opacity-0'}`}>
          <TintedIcon src={outline} color={t.ink} />
        </span>
        {/* count sits on the icon, same badge as the collapsed rail, so the key cap owns the right edge */}
        {item.count && (
          <span className={`${t.count} absolute left-[11px] -top-[8px] flex items-center px-[4px] py-[2px] rounded-[999px] border-2 border-white`}>
            <span className="font-medium leading-[11px] text-white text-[10px] whitespace-nowrap">{item.count}</span>
          </span>
        )}
      </span>
      <p className={`flex-[1_0_0] font-medium leading-[16.8px] min-w-px text-[14px] transition-colors duration-200 ${active ? t.text : 'text-[#5f5f5f] group-hover:text-[#111]'}`}>{item.label}</p>
      {/* digit cap: not on the open tab, and gone on hover / focus, where the "+" takes that spot */}
      {!active && <span data-kbd className="flex shrink-0 transition-opacity duration-150 group-hover:opacity-0 group-focus-visible:opacity-0 group-hover/add:opacity-0 group-focus-within/add:opacity-0"><Kbd>{digitOf(item.key)}</Kbd></span>}
    </button>
  )
  if (!addLabel || !onAdd) return row
  // the "+" is a sibling button (no nested buttons); it fades/scales in while the row is hovered or focused
  return (
    <div className="group/add relative shrink-0">
      {row}
      <button onClick={onAdd} aria-label={addLabel} title={addLabel}
        className="press absolute right-[6px] top-1/2 -translate-y-1/2 flex size-[26px] items-center justify-center rounded-[9px] opacity-0 scale-75 pointer-events-none transition-[opacity,transform,background-color] duration-200 ease-[cubic-bezier(.3,.7,.2,1)] hover:bg-[rgba(38,31,142,0.12)] group-hover/add:opacity-100 group-hover/add:scale-100 group-hover/add:pointer-events-auto focus-visible:opacity-100 focus-visible:scale-100 focus-visible:pointer-events-auto">
        <img alt="" className="block size-[18px]" src={A.plus} />
      </button>
    </div>
  )
}

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="flex gap-[8px] items-center overflow-clip px-[12px] shrink-0 w-full">{children}</div>
)

function StoreCard({ active, onOpenProfile, onSwitchStore }: { active?: boolean; onOpenProfile: () => void; onSwitchStore: () => void }) {
  const store = useActiveStore()
  return (
    <div
      className={`bg-white border flex flex-col gap-[8px] items-start overflow-clip p-[10px] rounded-[15px] shadow-[1px_3px_0px_0px_#d1d1d1] shrink-0 text-left w-[224px] transition-colors ${active ? 'border-[#261f8e]/55 bg-[#fafaff]' : 'border-[#d1d1d1] hover:border-[#b8b8c4]'}`}
    >
      <button
        type="button"
        onClick={onOpenProfile}
        aria-label="Open store profile"
        className="flex flex-col gap-[8px] items-start justify-center w-full text-left rounded-[10px] p-[4px] -m-[4px] hover:bg-[#f4f3fc]/60 transition-colors cursor-pointer"
      >
        <div className="flex items-start justify-between w-full">
          {store.avatar ? (
            <img alt={store.name} className="object-cover rounded-[30px] shrink-0 size-[35px]" src={store.avatar} />
          ) : (
            <div className="flex items-center justify-center rounded-[30px] bg-[#f4f3fc] shrink-0 size-[35px]">
              <img alt="" className="size-[22px]" src="/figma/sw-store-outline.svg" />
            </div>
          )}
          {store.hasBuy && (
            <div className="bg-[rgba(165,34,38,0.1)] flex items-start overflow-clip px-[8px] py-[4px] rounded-[37px] shrink-0">
              <div className="relative h-[10.971px] w-[25.575px]">
                <img alt="BUY" className="absolute left-0 top-0 h-[10.971px] w-[25.575px]" src={A.buyFrame} />
                <img alt="" className="absolute left-[2.55px] top-[2.19px] h-[6.237px] w-[12.837px]" src={A.buyA} />
                <img alt="" className="absolute left-[16.35px] top-[2.18px] h-[6.082px] w-[6.777px]" src={A.buyB} />
                <img alt="" className="absolute left-[20.95px] top-[5.89px] size-[1.882px]" src={A.buyDot} />
              </div>
            </div>
          )}
        </div>
        <div className="flex w-full items-center gap-[8px]">
          <div className="flex min-w-0 flex-1 flex-col gap-[4px] items-start overflow-clip">
            <p className="font-semibold leading-[normal] text-[16px] text-black tracking-[-0.32px] w-full truncate">
              {store.name}
            </p>
            <p className="font-normal leading-[1.2] overflow-hidden text-[#8a8989] text-[10px] text-ellipsis tracking-[-0.2px] w-full whitespace-nowrap">
              {store.location}{store.hasBuy ? ' · BUY' : ''}
            </p>
          </div>
          {/* Figma 3258:67479: chevron on the name row opens the store profile */}
          <img alt="" className="size-[16px] shrink-0" src={A.arrowRightRound} />
        </div>
      </button>
      <img alt="" className="block w-full h-px" src={A.switchDivider} />
      <button
        type="button"
        onClick={onSwitchStore}
        aria-label={`Switch store (${STORES.length} stores) · ${macKeys('Alt W')}`}
        className="flex gap-[6px] items-center py-[3px] px-[4px] -mx-[4px] w-[calc(100%+8px)] rounded-[8px] hover:bg-[#f4f3fc] transition-colors cursor-pointer text-left"
      >
        <div className="flex flex-1 gap-[6px] items-center min-w-0">
          <img alt="" className="size-[16px] shrink-0" src={A.switchStoreIcon} />
          <p className="font-medium leading-normal text-[#261f8e] text-[13px] truncate">Switch store</p>
        </div>
        <p className="font-normal leading-normal text-[#7a7a85] text-[12px] whitespace-nowrap shrink-0">
          {STORES.length} stores
        </p>
        <Kbd>{macKeys('Alt W')}</Kbd>
      </button>
    </div>
  )
}

type SidebarActive = NavKey | 'settings'
const toneOf = (k: SidebarActive): Tone => (k === 'buystore' || k === 'delivery' ? 'buy' : 'sell')
/** Last selected tab — every screen mounts its own Sidebar, so this lets the change animate across routes. */
let lastActive: SidebarActive | null = null

/** Sidebar for every screen. The active tab follows the route (behind New Order it shows the page underneath). */
export default function Sidebar() {
  const collapsed = useSidebarCollapsed()
  const { route, base, go } = useNav()
  const r = route === 'newbill' ? base : route
  // Delivery has no sidebar row of its own any more: it sits under BUY Store
  const active: SidebarActive = r === 'delivery' ? 'buystore' : r === 'welcome' ? 'home' : r
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [toast, setToast] = useState<{ title: string; detail?: string } | null>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof HTMLElement ? e.target : null
      // Alt W opens Switch store from anywhere except a running bill or an open pop-up
      if (e.altKey && e.code === 'KeyW' && route !== 'newbill' && !document.querySelector('[aria-modal], [data-overlay], [data-popup]')) {
        e.preventDefault(); setSwitcherOpen(true); return
      }
      if (route === 'newbill' || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
      if (el?.closest('input, textarea, select, [contenteditable="true"]') || document.querySelector('[aria-modal], [data-overlay], [data-popup]')) return
      const key = DIGIT_NAV[Number(e.code.replace(/^(Digit|Numpad)/, '')) - 1]
      if (!/^(Digit|Numpad)[1-9]$/.test(e.code) || !key) return
      e.preventDefault(); go(key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [route, go])
  // the card animates its width (258 <-> 72); the new layout fades in inside it
  return (
    <>
      <nav
        style={{ height: 'max(calc(100% - 32px), min(1000px, calc(100% - 24px)))', width: collapsed ? 72 : 258 }}
        className="absolute left-[16px] top-[16px] bg-white border border-[rgba(0,0,0,0.1)] overflow-clip rounded-[20px] z-10 transition-[width] duration-300 ease-[cubic-bezier(.3,.7,.2,1)]"
      >
        {collapsed ? (
          <Rail key="rail" active={active} onSwitchStore={() => setSwitcherOpen(true)} />
        ) : (
          <Full key="full" active={active} onSwitchStore={() => setSwitcherOpen(true)} />
        )}
      </nav>
      {switcherOpen && (
        <StagePortal>
          <StoreSwitcherModal
            onClose={() => setSwitcherOpen(false)}
            onSwitched={s =>
              setToast({
                title: `Switched to ${s.name}`,
                detail: `${s.location} · ${s.role}`,
              })
            }
          />
        </StagePortal>
      )}
      {toast && (
        <StagePortal>
          <Toast
            key={toast.title + (toast.detail ?? '')}
            title={toast.title}
            detail={toast.detail}
            onClose={() => setToast(null)}
          />
        </StagePortal>
      )}
    </>
  )
}

function useShown(active: SidebarActive) {
  // start on the previous tab, then switch on the next frame so colours and icons transition
  const [shown, setShown] = useState<SidebarActive>(lastActive ?? active)
  useEffect(() => {
    lastActive = active
    if (shown === active) return
    const r = requestAnimationFrame(() => setShown(active))
    return () => cancelAnimationFrame(r)
  }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
  return shown
}

/** Expanded sidebar (Figma Web/Sidebar 3258:67423), 258 wide. */
function Full({ active, onSwitchStore }: { active: SidebarActive; onSwitchStore: () => void }) {
  const { go } = useNav()
  const shown = useShown(active)
  const { track, box, animate } = useSlidingPill<HTMLDivElement>(active, 'sidebar')
  // Figma spacing needs ~1000px; on shorter canvases tighten the gaps so every item stays visible
  const h = useStage().height
  const compact = h < 960
  const g = compact ? { block: 'gap-[12px]', group: 'gap-[8px]' } : { block: 'gap-[24px]', group: 'gap-[16px]' }
  // items breathe with the window: 4px on short canvases, growing to the Figma 8px at ~1000px tall
  const itemGap = Math.round(Math.max(4, Math.min(8, 4 + ((h - 800) / 200) * 4)))
  const item = (it: Item) => <NavItem key={it.key} item={it} active={shown === it.key} onClick={() => go(it.key)} onAdd={() => go(it.key, { add: true })} />

  return (
    <div ref={track} className="fade-in relative w-[256px] h-full flex flex-col gap-[8px] justify-between items-start p-[16px]">
      <SlidingPill box={box} animate={animate} className="rounded-[15px]" style={{ backgroundColor: TONE[toneOf(shown)].active }} />
      {/* menu scrolls on very short windows so Help and the store card stay pinned to the bottom */}
      <div className={`flex flex-col ${g.block} items-start min-h-0 overflow-y-auto slim-scrollbar shrink w-[242px] -mr-[18px]`}>
        <div className="flex items-center justify-between shrink-0 w-full">
          {/* mark + two-line wordmark: "Modulus" over "Sell", same navy as the mark, block height = mark height */}
          <button className="press flex shrink-0 items-center gap-[8px]" onClick={() => go('home')} aria-label="Modulus Sell · Home">
            <SellLogo height={32} />
            <span className="flex flex-col items-start text-[#261f8e]">
              <span className="text-[13px] font-semibold leading-[1.1] tracking-[-0.3px]">Modulus</span>
              <span className="text-[13px] font-semibold leading-[1.1] tracking-[-0.3px]">Sell</span>
            </span>
          </button>
          <button onClick={() => setSidebarCollapsed(true)} aria-label="Collapse sidebar" title="Collapse sidebar"
            className="press group relative flex items-center justify-center rounded-[8px] shrink-0 size-[28px] -m-[2px] hover:bg-[#eae9f4]">
            {/* panel icon; on hover it turns into the left double arrow (mirror of the rail's expand arrow) */}
            <img alt="" className="block size-[24px] transition-[opacity,transform] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] group-hover:opacity-0 group-hover:scale-75" src={A.collapse} />
            <img alt="" className="absolute block size-[24px] -scale-x-100 opacity-0 translate-x-[6px] transition-[opacity,transform] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] group-hover:opacity-100 group-hover:translate-x-0" src={A.expand} />
          </button>
        </div>
        <div className="flex flex-col gap-[8px] items-start shrink-0 w-[224px]">
          <button onClick={() => go('newbill')} className="press bg-[#261f8e] flex h-[46px] items-center justify-between overflow-clip px-[16px] rounded-[20px] shrink-0 w-full">
            <span className="flex gap-[4px] items-center shrink-0">
              <img alt="" className="block shrink-0 size-[16px]" src={A.add} />
              <span className="font-medium leading-[16.8px] text-white text-[14px] whitespace-nowrap">New Order (Bill)</span>
            </span>
            <NavyKeys k="B" />
          </button>
          <div className="flex gap-[8px] items-start w-full">
            <SideAction label="Scan item" sub="By barcode" k="S" onClick={() => { openDirect('scan'); go('newbill') }} />
            <SideAction label="Quick bill" sub="By amount" k="Q" onClick={() => { openDirect('quick'); go('newbill') }} />
          </div>
        </div>
        <div className={`flex flex-col ${g.group} items-start shrink-0 w-full`}>
          <div className="flex flex-col gap-[4px] items-start shrink-0 w-full">
            <SectionLabel><p className="font-medium leading-[11px] text-[#767676] text-[10px] tracking-[-0.25px] whitespace-nowrap">Menu</p></SectionLabel>
            <div className="flex flex-col items-start shrink-0" style={{ gap: itemGap }}>{MENU.map(item)}</div>
          </div>
          <div className="flex flex-col gap-[4px] items-start shrink-0 w-full">
            <SectionLabel>
              <p className="font-medium leading-[11px] text-[#a52226] text-[10px] tracking-[-0.25px] whitespace-nowrap">BUY Store</p>
              <div className="flex-[1_0_0] h-[4px] min-w-px" />
              <div className="bg-[#e6f7e7] flex gap-[4px] items-center overflow-clip px-[8px] py-[2px] rounded-[999px] shrink-0">
                <img alt="" className="block shrink-0 size-[6px]" src={A.liveDot} />
                <p className="font-medium leading-[11px] text-[#00800a] text-[10px] whitespace-nowrap">Live</p>
              </div>
            </SectionLabel>
            <div className="flex flex-col items-start shrink-0" style={{ gap: itemGap }}>{BUY.map(item)}</div>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-[8px] items-start shrink-0">
        <StoreCard
          active={active === 'settings'}
          onOpenProfile={() => {
            openSettingsAt('store-info', null)
            go('settings')
          }}
          onSwitchStore={onSwitchStore}
        />
      </div>
    </div>
  )
}

/* ---------------- collapsed rail (Figma Web/Sidebar · Rail 3811:102369), 72 wide ---------------- */
const RAIL_TONE = { sell: '#eae9f4', buy: 'rgba(165,34,38,0.1)' }

/** Rail sizes by window height: the collapsed rail never scrolls, it tightens instead. */
const RAIL_FIT = {
  roomy: { item: 'p-[11px]', action: 'size-[44px]', newOrder: 'p-[12px]', gap: 'gap-[8px]', block: 'gap-[16px]', badge: 'left-[27px] top-[4px]' },
  compact: { item: 'p-[9px]', action: 'size-[40px]', newOrder: 'p-[10px]', gap: 'gap-[4px]', block: 'gap-[8px]', badge: 'left-[25px] top-[2px]' },
  tight: { item: 'p-[7px]', action: 'size-[36px]', newOrder: 'p-[8px]', gap: 'gap-[4px]', block: 'gap-[8px]', badge: 'left-[23px] top-0' },
}
type RailFit = typeof RAIL_FIT.roomy

function RailItem({ item, active, onClick, fit }: { item: Item; active: boolean; onClick: () => void; fit: RailFit }) {
  const t = TONE[item.tone ?? 'sell']
  const outline = ICON[item.key]
  return (
    <button data-pill={item.key} onClick={onClick} aria-label={item.label} title={`${item.label} · ${digitOf(item.key)}`} aria-current={active ? 'page' : undefined}
      className={`group relative flex items-center justify-center ${fit.item} rounded-[14px] shrink-0 transition-colors duration-200 ${active ? '' : t.hover}`}>
      <span className="relative block size-[22px]">
        <img alt="" className={`absolute inset-0 block size-[22px] transition-opacity duration-300 ${active ? 'opacity-0' : ''}`} src={outline} />
        <span className={`absolute inset-0 transition-opacity duration-300 ${active ? '' : 'opacity-0'}`}>
          <TintedIcon src={outline} color={t.ink} size={22} />
        </span>
      </span>
      {item.count && (
        <span className={`${t.count} absolute ${fit.badge} flex items-center px-[4px] py-[2px] rounded-[999px] border-2 border-white`}>
          <span className="font-medium leading-[11px] text-white text-[10px] whitespace-nowrap">{item.count}</span>
        </span>
      )}
    </button>
  )
}

function Rail({ active, onSwitchStore }: { active: SidebarActive; onSwitchStore: () => void }) {
  const { go } = useNav()
  const store = useActiveStore()
  const shown = useShown(active)
  const { track, box, animate } = useSlidingPill<HTMLDivElement>(active, 'sidebar-rail')
  const h = useStage().height
  const fit = RAIL_FIT[h >= 860 ? 'roomy' : h >= 740 ? 'compact' : 'tight']
  const item = (it: Item) => <RailItem key={it.key} item={it} active={shown === it.key} onClick={() => go(it.key)} fit={fit} />
  const settingsOn = active === 'settings'
  return (
    // no vertical scroll in the rail: sizes step down with the window height (RAIL_FIT) so everything fits
    <div ref={track} className="fade-in relative w-[70px] h-full flex flex-col items-center overflow-hidden pt-[16px] pb-[16px]">
      <SlidingPill box={box} animate={animate} className="rounded-[14px]" style={{ backgroundColor: RAIL_TONE[toneOf(shown)] }} />
      <div className={`flex flex-col ${fit.block} items-center shrink-0`}>
        {/* SELL mark; on hover it morphs into the lavender expand arrow (Figma 3811:102830) */}
        <button onClick={() => setSidebarCollapsed(false)} aria-label="Expand sidebar" title="Expand sidebar"
          className="group relative h-[35px] w-[49px] shrink-0">
          <span className="absolute inset-0 transition-[opacity,transform] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] group-hover:opacity-0 group-hover:scale-75">
            <img alt="SELL" className="absolute left-0 top-[17.14%] bottom-[14.29%] w-[49px] h-[24px] max-w-none" src={A.railLogoA} />
            <img alt="" className="absolute left-[calc(50%-0.31px)] -translate-x-1/2 top-[35.41%] w-[34.926px] h-[11.08px] max-w-none" src={A.railLogoB} />
          </span>
          <span className="absolute left-1/2 top-0 -ml-[23px] flex h-[35px] w-[46px] items-center justify-center rounded-[14px] bg-[#eae9f4] opacity-0 scale-50 transition-[opacity,transform] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] group-hover:opacity-100 group-hover:scale-100">
            <img alt="" className="block size-[24px] -translate-x-[6px] transition-transform duration-300 group-hover:translate-x-0" src={A.expand} />
          </span>
        </button>
        <div className={`flex flex-col ${fit.gap} items-center shrink-0`}>
          <button onClick={() => go('newbill')} aria-label="New Order (Bill)" title="New Order (Bill) · B"
            className={`press bg-[#261f8e] flex items-start overflow-clip ${fit.newOrder} rounded-[999px] shrink-0 hover:shadow-[0_4px_12px_rgba(38,31,142,0.3)]`}>
            <img alt="" className="block size-[20px]" src={A.add} />
          </button>
          <button onClick={() => { openDirect('scan'); go('newbill') }} aria-label="Scan item by barcode (S)" title="Scan item · by barcode · S"
            className={`press bg-white border border-[#e4e4e4] hover:border-[#261f8e]/40 flex items-center justify-center rounded-[999px] shrink-0 ${fit.action} transition-colors`}>
            <img alt="" className="block size-[20px]" src={A.railScanBarcode} />
          </button>
          <button onClick={() => { openDirect('quick'); go('newbill') }} aria-label="Quick bill, only the amount (Q)" title="Quick bill · only the amount, no items · Q"
            className={`press bg-white border border-[#e4e4e4] hover:border-[#261f8e]/40 flex items-center justify-center rounded-[999px] shrink-0 ${fit.action} transition-colors`}>
            <img alt="" className="block size-[20px]" src={A.quickBill} />
          </button>
        </div>
        <div className="bg-[#e4e4e4] h-px rounded-[19px] w-[40px] shrink-0" />
        <div className={`flex flex-col ${fit.gap} items-center shrink-0`}>
          <div className={`flex flex-col ${fit.gap} items-start`}>{MENU.map(item)}</div>
          <div className="bg-[#e4e4e4] h-px rounded-[19px] w-[40px] shrink-0" />
          <div className={`flex flex-col ${fit.gap} items-start`}>{BUY.map(item)}</div>
        </div>
      </div>
      <div className="flex-[1_0_0] min-h-[8px] w-[4px]" />
      {/* store: just the avatar (opens the store profile) with a navy swap-arrows badge on its corner for Switch store (Alt W).
          The BUY chip is left out here: BUY Store already has its own row above. */}
      <div className="relative shrink-0" title={`${store.name} · ${store.location}`}>
        <button
          type="button"
          onClick={() => { openSettingsAt('store-info', null); go('settings') }}
          aria-label="Open store profile"
          className={`press flex items-center justify-center rounded-[999px] p-[2px] border-2 transition-colors ${settingsOn ? 'border-[#261f8e]' : 'border-[#e4e4e4] hover:border-[#d1d1d1]'}`}
        >
          {store.avatar ? (
            <img alt={store.name} className="object-cover rounded-[30px] shrink-0 size-[36px]" src={store.avatar} />
          ) : (
            <span className="flex items-center justify-center rounded-[30px] bg-[#f4f3fc] shrink-0 size-[36px]">
              <img alt="" className="size-[20px]" src="/figma/sw-store-outline.svg" />
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={onSwitchStore}
          aria-label={`Switch store (${STORES.length} stores)`}
          title={`Switch store · ${STORES.length} stores · ${macKeys('Alt W')}`}
          className="press absolute -right-[8px] -bottom-[4px] flex items-center justify-center rounded-[999px] size-[24px] bg-[#261f8e] border-2 border-white hover:shadow-[0_2px_8px_rgba(38,31,142,0.35)] transition-shadow"
        >
          <img alt="" className="size-[14px]" src={A.railSwitch} />
        </button>
      </div>
    </div>
  )
}

/** Sidebar quick action (Scan item S / Quick bill Q): name, what it does in plain words, and its key on the right. */
function SideAction({ label, sub, k, onClick }: { label: string; sub: string; k: string; onClick: () => void }) {
  return (
    <button onClick={onClick} title={`${label} · ${sub.toLowerCase()} · ${macKeys(k)}`}
      className="press flex h-[46px] min-w-0 flex-1 items-center justify-between rounded-[20px] bg-white pl-[16px] pr-[8px] shadow-[inset_0_0_0_1px_#e4e4e4] transition-colors hover:bg-[rgba(38,31,142,0.04)]">
      <span className="flex flex-col items-start whitespace-nowrap">
        <span className="text-[13px] font-semibold leading-[16px] text-[#261f8e]">{label}</span>
        <span className="text-[11px] leading-[14px] text-[#737380]">{sub}</span>
      </span>
      <Kbd className="!min-w-[16px] !px-[4px] !py-[2px]">{k}</Kbd>
    </button>
  )
}

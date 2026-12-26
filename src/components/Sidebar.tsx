// Web/Sidebar (Figma 3258:67423) — 258 × 1000 white card, r20, 10% black stroke. One component for every screen:
// the active tab follows the current route, and the active item shows the same outline icon in the tone colour.
// Items follow Web/Nav Item (3118:19782): Default / Hover / Active × tone Sell (navy) / BUY (maroon).
import { leavePage } from './ui/discardGuard'
import BuyImg from './ui/BuyImg'
import { useBuyStatus, useOnlineWaiting } from '../screens/home/data'
import { openDirect } from '../screens/newbill/direct'
import { memo, useEffect, useState, useSyncExternalStore } from 'react'
import { trShort, useLang } from '../i18n/i18n'
import { StagePortal, useNav, useStage, type Route } from '../nav'
import StoreSwitcherModal from './StoreSwitcherModal'
import { useActiveStore } from '../data/activeStore'
import { NEW_SHOP } from '../data/fresh'
import { STORES } from '../data/stores'
import { SlidingPill, useSlidingPill } from './ui/SlidingPill'
import { useTablet } from './device'
import Overlay from './ui/Overlay'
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
  { key: 'orders', label: 'Orders' },
  { key: 'products', label: 'Products' },
  { key: 'customers', label: 'Customers' },
  { key: 'vendors', label: 'Vendors' },
  { key: 'offers', label: 'Offers' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'reports', label: 'Reports' },
]
const BUY: Item[] = [
  { key: 'buystore', label: 'BUY Store', tone: 'buy' },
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
  sell: { ink: 'var(--color-brand)', active: 'color-mix(in srgb, var(--color-brand) 10%, transparent)', hover: 'hover:bg-brand/5', text: 'text-brand', count: 'bg-brand' },
  buy: { ink: 'var(--color-buy)', active: 'color-mix(in srgb, var(--color-buy) 10%, transparent)', hover: 'hover:bg-buy/5', text: 'text-buy', count: 'bg-buy' },
}

/** Outline glyph recoloured to the tone (CSS mask). */
function TintedIcon({ src, color, size = 20 }: { src: string; color: string; size?: number }) {
  const mask = `url("${src}") center / contain no-repeat`
  return <span aria-hidden className="absolute inset-0 block" style={{ width: size, height: size, backgroundColor: color, WebkitMask: mask, mask }} />
}

/** `touch`: the tablet menu. Taller rows, and the "+" always shows (there is no hover). */
function NavItem({ item, active, onClick, onAdd, touch }: { item: Item; active: boolean; onClick: () => void; onAdd?: () => void; touch?: boolean }) {
  const t = TONE[item.tone ?? 'sell']
  const outline = ICON[item.key]
  const addLabel = ADD[item.key]
  const row = (
    <button
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      data-pill={item.key}
      // the active background is the Sidebar's sliding pill; the grey outline cross-fades to the tinted one
      className={`group relative flex gap-[12px] ${touch ? 'h-[48px]' : 'h-[38px]'} items-center pl-[12px] pr-[8px] rounded-[15px] shrink-0 text-left w-[224px] transition-colors duration-200 ${active ? '' : t.hover}`}
    >
      <span className="relative block shrink-0 size-[20px]">
        <BuyImg className={`absolute inset-0 block size-[20px] transition-opacity duration-300 ${active ? 'opacity-0' : ''}`} src={outline} />
        <span className={`absolute inset-0 transition-opacity duration-300 ${active ? '' : 'opacity-0'}`}>
          <TintedIcon src={outline} color={t.ink} />
        </span>
        {/* count sits on the icon, same badge as the collapsed rail, so the key cap owns the right edge */}
        {item.count && (
          <span className={`${t.count} absolute left-[11px] -top-[8px] flex items-center px-[4px] py-[2px] rounded-[999px] border-2 border-surface`}>
            <span className="font-medium leading-[11px] text-inverse text-caption whitespace-nowrap">{item.count}</span>
          </span>
        )}
      </span>
      <p className={`flex-[1_0_0] font-medium leading-[16.8px] min-w-px text-body-medium transition-colors duration-200 ${active ? t.text : 'text-neutral-700 group-hover:text-primary'}`}>{item.label}</p>
      {/* digit cap: not on the open tab, and gone on hover / focus, where the "+" takes that spot */}
      {!active && !touch && <span data-kbd className="flex shrink-0 transition-opacity duration-150 group-hover:opacity-0 group-focus-visible:opacity-0 group-hover/add:opacity-0 group-focus-within/add:opacity-0"><Kbd>{digitOf(item.key)}</Kbd></span>}
    </button>
  )
  if (!addLabel || !onAdd) return row
  // the "+" is a sibling button (no nested buttons); it fades/scales in while the row is hovered or focused
  return (
    <div className="group/add relative shrink-0">
      {row}
      <button onClick={onAdd} aria-label={addLabel} title={addLabel}
        className={`press absolute top-1/2 -translate-y-1/2 flex items-center justify-center ${touch ? 'right-0 size-[44px] rounded-[14px]' : 'right-[6px] size-[26px] rounded-[9px] opacity-0 scale-75 pointer-events-none'} transition-[opacity,transform,background-color] duration-200 ease-[cubic-bezier(.3,.7,.2,1)] hover:bg-brand/12 group-hover/add:opacity-100 group-hover/add:scale-100 group-hover/add:pointer-events-auto focus-visible:opacity-100 focus-visible:scale-100 focus-visible:pointer-events-auto`}>
        <img alt="" className="block size-[18px]" src={A.plus} />
      </button>
    </div>
  )
}

/** how many shops the owner has; nothing when it is only this one */
const count = STORES.length > 1 ? ` (${STORES.length} stores)` : ''

/** Orders shows how many BUY orders wait for a yes (Orders › Online). BUY Store shows its news, once the store has one. */
function useMenu() {
  const { toConfirm } = useOnlineWaiting(), hasBuy = useBuyStatus() !== 'none'
  return {
    menu: MENU.map(i => (i.key === 'orders' && toConfirm ? { ...i, count: String(toConfirm) } : i)),
    buy: hasBuy && !NEW_SHOP ? BUY.map(i => ({ ...i, count: '2' })) : BUY,
  }
}

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="flex gap-[8px] items-center overflow-clip px-[12px] shrink-0 w-full">{children}</div>
)

function StoreCard({ active, onOpenProfile, onSwitchStore }: { active?: boolean; onOpenProfile: () => void; onSwitchStore: () => void }) {
  const store = useActiveStore(), hasBuy = useBuyStatus() !== 'none'
  return (
    <div
      className={`bg-surface border flex flex-col gap-[4px] items-start overflow-clip p-[4px] rounded-[16px] shadow-[1px_3px_0px_0px_var(--color-neutral-300)] shrink-0 text-left w-[224px] transition-colors ${active ? 'border-brand/55 bg-neutral-20' : 'border-neutral-300 hover:border-slate-300'}`}
    >
      <button
        type="button"
        onClick={onOpenProfile}
        aria-label="Open store profile"
        className="flex flex-col gap-[8px] items-start justify-center w-full text-left rounded-[12px] p-[8px] hover:bg-brand-subtle/60 transition-colors cursor-pointer"
      >
        <div className="flex items-start justify-between w-full">
          {store.avatar ? (
            <img alt={store.name} className="object-cover rounded-[30px] shrink-0 size-[35px]" src={store.avatar} />
          ) : (
            <div className="flex items-center justify-center rounded-[30px] bg-brand-subtle shrink-0 size-[35px]">
              <img alt="" className="size-[22px]" src="/figma/sw-store-outline.svg" />
            </div>
          )}
          {hasBuy && (
            <div className="bg-buy/10 flex items-start overflow-clip px-[8px] py-[4px] rounded-[37px] shrink-0">
              <div className="relative h-[10.971px] w-[25.575px]">
                <BuyImg alt="BUY" className="absolute left-0 top-0 h-[10.971px] w-[25.575px]" src={A.buyFrame} />
                <BuyImg className="absolute left-[2.55px] top-[2.19px] h-[6.237px] w-[12.837px]" src={A.buyA} />
                <BuyImg className="absolute left-[16.35px] top-[2.18px] h-[6.082px] w-[6.777px]" src={A.buyB} />
                <img alt="" className="absolute left-[20.95px] top-[5.89px] size-[1.882px]" src={A.buyDot} />
              </div>
            </div>
          )}
        </div>
        <div className="flex w-full items-center gap-[8px]">
          <div className="flex min-w-0 flex-1 flex-col gap-[4px] items-start overflow-clip">
            <p className="font-semibold leading-[normal] text-body-large text-ink tracking-[-0.32px] w-full truncate">
              {store.name}
            </p>
            <p className="font-normal leading-[1.2] overflow-hidden text-muted text-caption text-ellipsis tracking-[-0.2px] w-full whitespace-nowrap">
              {store.location}{hasBuy ? ' · BUY' : ''}
            </p>
          </div>
          {/* Figma 3258:67479: chevron on the name row opens the store profile */}
          <img alt="" className="size-[16px] shrink-0" src={A.arrowRightRound} />
        </div>
      </button>
      <div className="w-full px-[8px]"><img alt="" className="block w-full h-px" src={A.switchDivider} /></div>
      <button
        type="button"
        onClick={onSwitchStore}
        aria-label={`Switch store${count} · ${macKeys('Alt W')}`}
        className="flex gap-[8px] items-center p-[8px] w-full rounded-[12px] hover:bg-brand-subtle/60 transition-colors cursor-pointer text-left"
      >
        <div className="flex flex-1 gap-[4px] items-center min-w-0">
          <img alt="" className="size-[16px] shrink-0" src={A.switchStoreIcon} />
          <p className="font-medium leading-normal text-brand text-body-small-plus truncate">Switch store</p>
        </div>
        {STORES.length > 1 && <p className="font-normal leading-normal text-slate-500 text-body-small whitespace-nowrap shrink-0">{STORES.length} stores</p>}
        <Kbd>{macKeys('Alt W')}</Kbd>
      </button>
    </div>
  )
}

type SidebarActive = NavKey | 'settings'
const toneOf = (k: SidebarActive): Tone => (k === 'buystore' || k === 'delivery' ? 'buy' : 'sell')

const hashChanged = (f: () => void) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }

/** The app's one sidebar (App draws it next to the page). The active tab follows the address, so it moves on the click itself
 *  and not when the new page is ready; behind New Order it shows the page underneath. */
// memo: it stays as drawn while the page beside it changes (arrow keys, typing, ticks)
export default memo(function Sidebar() {
  useLang()
  const collapsed = useSidebarCollapsed()
  const tablet = useTablet()
  /** tablet: the full menu, open over the page */
  const [menuOpen, setMenuOpen] = useState(false)
  // the page can stay mounted behind New Order, so any page change (Back included) closes the menu
  useEffect(() => {
    const close = () => setMenuOpen(false)
    window.addEventListener('hashchange', close)
    return () => window.removeEventListener('hashchange', close)
  }, [])
  const { base, go } = useNav()
  const route = useSyncExternalStore(hashChanged, () => location.hash.slice(2)) as Route
  const r = route === 'newbill' ? base : route
  // Delivery has no sidebar row of its own any more: it sits under BUY Store
  const active: SidebarActive = r === 'delivery' ? 'buystore' : r === 'welcome' || r === 'newstore' ? 'home' : r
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
  // Switch store and its toast, the same on every size
  const after = (
    <>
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
  if (tablet) {
    const closeMenu = () => setMenuOpen(false)
    return (
      <>
        <nav aria-label="Pages" className="absolute left-[8px] top-[8px] bottom-[8px] w-[88px] bg-surface border border-black/10 overflow-clip rounded-[20px] z-10">
          <TabletRail active={active} onMenu={() => setMenuOpen(true)} onSwitchStore={() => setSwitcherOpen(true)} />
        </nav>
        {menuOpen && <TabletMenu active={active} onClose={closeMenu} onSwitchStore={() => { closeMenu(); setSwitcherOpen(true) }} />}
        {after}
      </>
    )
  }
  // the card animates its width (258 <-> 72); the new layout fades in inside it
  return (
    <>
      <nav
        style={{ height: 'max(calc(100% - 32px), min(1000px, calc(100% - 24px)))', width: collapsed ? 72 : 258 }}
        className="absolute left-[16px] top-[16px] bg-surface border border-black/10 overflow-clip rounded-[20px] z-10 transition-[width] duration-300 ease-[cubic-bezier(.3,.7,.2,1)]"
      >
        {collapsed ? (
          <Rail key="rail" active={active} onSwitchStore={() => setSwitcherOpen(true)} />
        ) : (
          <Full key="full" active={active} onSwitchStore={() => setSwitcherOpen(true)} />
        )}
      </nav>
      {after}
    </>
  )
})

/** Expanded sidebar (Figma Web/Sidebar 3258:67423), 258 wide. */
function Full({ active, onSwitchStore, onClose }: { active: SidebarActive; onSwitchStore: () => void; /** tablet menu: closes after a tap */ onClose?: () => void }) {
  const nav = useNav()
  const go: typeof nav.go = (...to) => { onClose?.(); nav.go(...to) }
  const { menu, buy } = useMenu(), buyStatus = useBuyStatus()
  const { track, box, animate } = useSlidingPill<HTMLDivElement>(active)
  // Figma spacing needs ~1000px; on shorter canvases tighten the gaps so every item stays visible
  const { height, hidden } = useStage(), h = height + hidden
  const compact = h < 960
  const g = compact ? { block: 'gap-[12px]', group: 'gap-[8px]' } : { block: 'gap-[24px]', group: 'gap-[16px]' }
  // items breathe with the window: 4px on short canvases, growing to the Figma 8px at ~1000px tall
  const itemGap = Math.round(Math.max(4, Math.min(8, 4 + ((h - 800) / 200) * 4)))
  const item = (it: Item) => <NavItem touch={!!onClose} key={it.key} item={it} active={active === it.key} onClick={() => go(it.key)} onAdd={() => go(it.key, { add: true })} />

  return (
    <div ref={track} className="fade-in relative w-[256px] h-full flex flex-col gap-[8px] justify-between items-start p-[16px]">
      <SlidingPill box={box} animate={animate} className="rounded-[15px]" style={{ backgroundColor: TONE[toneOf(active)].active }} />
      {/* menu scrolls on very short windows so Help and the store card stay pinned to the bottom */}
      <div className={`flex flex-col ${g.block} items-start min-h-0 overflow-y-auto slim-scrollbar shrink w-[242px] -mr-[18px]`}>
        <div className="flex items-center justify-between shrink-0 w-full">
          {/* mark + two-line wordmark: "Modulus" over "Sell", same navy as the mark, block height = mark height */}
          <button className="press flex shrink-0 items-center gap-[8px]" onClick={() => go('home')} aria-label="Modulus Sell · Home">
            <SellLogo height={32} />
            <span className="flex flex-col items-start text-brand">
              <span className="text-body-small-plus font-semibold leading-[1.1] tracking-[-0.3px]">Modulus</span>
              <span className="text-body-small-plus font-semibold leading-[1.1] tracking-[-0.3px]">Sell</span>
            </span>
          </button>
          <button onClick={onClose ?? (() => setSidebarCollapsed(true))} aria-label={onClose ? 'Close menu' : 'Collapse sidebar'} title={onClose ? 'Close menu' : 'Collapse sidebar'}
            className={`press group relative flex items-center justify-center rounded-[8px] shrink-0 ${onClose ? 'size-[44px] -m-[8px]' : 'size-[28px] -m-[2px]'} hover:bg-brand-soft`}>
            {/* panel icon; on hover it turns into the left double arrow (mirror of the rail's expand arrow) */}
            <img alt="" className="block size-[24px] transition-[opacity,transform] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] group-hover:opacity-0 group-hover:scale-75" src={A.collapse} />
            <img alt="" className="absolute block size-[24px] -scale-x-100 opacity-0 translate-x-[6px] transition-[opacity,transform] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] group-hover:opacity-100 group-hover:translate-x-0" src={A.expand} />
          </button>
        </div>
        <div className="flex flex-col gap-[8px] items-start shrink-0 w-[224px]">
          <button onClick={() => go('newbill')} className="press bg-brand flex h-[46px] items-center justify-between overflow-clip px-[16px] rounded-[20px] shrink-0 w-full">
            <span className="flex gap-[4px] items-center shrink-0">
              <img alt="" className="block shrink-0 size-[16px]" src={A.add} />
              <span className="font-medium leading-[16.8px] text-inverse text-body-medium whitespace-nowrap">New Order (Bill)</span>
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
            <SectionLabel><p className="font-medium leading-[11px] text-tertiary text-caption tracking-[-0.25px] whitespace-nowrap">Menu</p></SectionLabel>
            <div className="flex flex-col items-start shrink-0" style={{ gap: itemGap }}>{menu.map(item)}</div>
          </div>
          <div className="flex flex-col gap-[4px] items-start shrink-0 w-full">
            <SectionLabel>
              <p className="font-medium leading-[11px] text-buy text-caption tracking-[-0.25px] whitespace-nowrap">BUY Store</p>
              <div className="flex-[1_0_0] h-[4px] min-w-px" />
              {buyStatus === 'live' && <div className="bg-success-subtle flex gap-[4px] items-center overflow-clip px-[8px] py-[2px] rounded-[999px] shrink-0">
                <img alt="" className="block shrink-0 size-[6px]" src={A.liveDot} />
                <p className="font-medium leading-[11px] text-success-700 text-caption whitespace-nowrap">Live</p>
              </div>}
            </SectionLabel>
            <div className="flex flex-col items-start shrink-0" style={{ gap: itemGap }}>{buy.map(item)}</div>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-[8px] items-start shrink-0">
        <StoreCard
          active={active === 'settings'}
          onOpenProfile={() => {
            leavePage(() => { openSettingsAt('store-info', null); go('settings') })
          }}
          onSwitchStore={onSwitchStore}
        />
      </div>
    </div>
  )
}

/* ---------------- collapsed rail (Figma Web/Sidebar · Rail 3811:102369), 72 wide ---------------- */
const RAIL_TONE = { sell: 'var(--color-primary-100)', buy: 'color-mix(in srgb, var(--color-buy) 10%, transparent)' }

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
        <BuyImg className={`absolute inset-0 block size-[22px] transition-opacity duration-300 ${active ? 'opacity-0' : ''}`} src={outline} />
        <span className={`absolute inset-0 transition-opacity duration-300 ${active ? '' : 'opacity-0'}`}>
          <TintedIcon src={outline} color={t.ink} size={22} />
        </span>
      </span>
      {item.count && (
        <span className={`${t.count} absolute ${fit.badge} flex items-center px-[4px] py-[2px] rounded-[999px] border-2 border-surface`}>
          <span className="font-medium leading-[11px] text-inverse text-caption whitespace-nowrap">{item.count}</span>
        </span>
      )}
    </button>
  )
}

function Rail({ active, onSwitchStore }: { active: SidebarActive; onSwitchStore: () => void }) {
  const { go } = useNav()
  const store = useActiveStore()
  const { menu, buy } = useMenu()
  const { track, box, animate } = useSlidingPill<HTMLDivElement>(active)
  const { height, hidden } = useStage(), h = height + hidden
  const fit = RAIL_FIT[h >= 860 ? 'roomy' : h >= 740 ? 'compact' : 'tight']
  const item = (it: Item) => <RailItem key={it.key} item={it} active={active === it.key} onClick={() => go(it.key)} fit={fit} />
  const settingsOn = active === 'settings'
  return (
    // no vertical scroll in the rail: sizes step down with the window height (RAIL_FIT) so everything fits
    <div ref={track} className="fade-in relative w-[70px] h-full flex flex-col items-center overflow-hidden pt-[16px] pb-[16px]">
      <SlidingPill box={box} animate={animate} className="rounded-[14px]" style={{ backgroundColor: RAIL_TONE[toneOf(active)] }} />
      <div className={`flex flex-col ${fit.block} items-center shrink-0`}>
        {/* SELL mark; on hover it morphs into the lavender expand arrow (Figma 3811:102830) */}
        <button onClick={() => setSidebarCollapsed(false)} aria-label="Expand sidebar" title="Expand sidebar"
          className="group relative h-[35px] w-[49px] shrink-0">
          <span className="absolute inset-0 transition-[opacity,transform] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] group-hover:opacity-0 group-hover:scale-75">
            <img alt="SELL" className="absolute left-0 top-[17.14%] bottom-[14.29%] w-[49px] h-[24px] max-w-none" src={A.railLogoA} />
            <img alt="" className="absolute left-[calc(50%-0.31px)] -translate-x-1/2 top-[35.41%] w-[34.926px] h-[11.08px] max-w-none" src={A.railLogoB} />
          </span>
          <span className="absolute left-1/2 top-0 -ml-[23px] flex h-[35px] w-[46px] items-center justify-center rounded-[14px] bg-brand-soft opacity-0 scale-50 transition-[opacity,transform] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] group-hover:opacity-100 group-hover:scale-100">
            <img alt="" className="block size-[24px] -translate-x-[6px] transition-transform duration-300 group-hover:translate-x-0" src={A.expand} />
          </span>
        </button>
        <div className={`flex flex-col ${fit.gap} items-center shrink-0`}>
          <button onClick={() => go('newbill')} aria-label="New Order (Bill)" title="New Order (Bill) · B"
            className={`press bg-brand flex items-start overflow-clip ${fit.newOrder} rounded-[999px] shrink-0 hover:shadow-[0_4px_12px_--alpha(var(--color-brand)/30%)]`}>
            <img alt="" className="block size-[20px]" src={A.add} />
          </button>
          <button onClick={() => { openDirect('scan'); go('newbill') }} aria-label="Scan item by barcode (S)" title="Scan item · by barcode · S"
            className={`press bg-surface border border-strong hover:border-brand/40 flex items-center justify-center rounded-[999px] shrink-0 ${fit.action} transition-colors`}>
            <img alt="" className="block size-[20px]" src={A.railScanBarcode} />
          </button>
          <button onClick={() => { openDirect('quick'); go('newbill') }} aria-label="Quick bill, only the amount (Q)" title="Quick bill · only the amount, no items · Q"
            className={`press bg-surface border border-strong hover:border-brand/40 flex items-center justify-center rounded-[999px] shrink-0 ${fit.action} transition-colors`}>
            <img alt="" className="block size-[20px]" src={A.quickBill} />
          </button>
        </div>
        <div className="bg-neutral-200 h-px rounded-[19px] w-[40px] shrink-0" />
        <div className={`flex flex-col ${fit.gap} items-center shrink-0`}>
          <div className={`flex flex-col ${fit.gap} items-start`}>{menu.map(item)}</div>
          <div className="bg-neutral-200 h-px rounded-[19px] w-[40px] shrink-0" />
          <div className={`flex flex-col ${fit.gap} items-start`}>{buy.map(item)}</div>
        </div>
      </div>
      <div className="flex-[1_0_0] min-h-[8px] w-[4px]" />
      {/* store: just the avatar (opens the store profile) with a navy swap-arrows badge on its corner for Switch store (Alt W).
          The BUY chip is left out here: BUY Store already has its own row above. */}
      <div className="relative shrink-0" title={`${store.name} · ${store.location}`}>
        <button
          type="button"
          onClick={() => leavePage(() => { openSettingsAt('store-info', null); go('settings') })}
          aria-label="Open store profile"
          className={`press flex items-center justify-center rounded-[999px] p-[2px] border-2 transition-colors ${settingsOn ? 'border-brand' : 'border-default hover:border-neutral-300'}`}
        >
          {store.avatar ? (
            <img alt={store.name} className="object-cover rounded-[30px] shrink-0 size-[36px]" src={store.avatar} />
          ) : (
            <span className="flex items-center justify-center rounded-[30px] bg-brand-subtle shrink-0 size-[36px]">
              <img alt="" className="size-[20px]" src="/figma/sw-store-outline.svg" />
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={onSwitchStore}
          aria-label={`Switch store${count}`}
          title={`Switch store${STORES.length > 1 ? ` · ${STORES.length} stores` : ''} · ${macKeys('Alt W')}`}
          className="press absolute -right-[8px] -bottom-[4px] flex items-center justify-center rounded-[999px] size-[24px] bg-brand border-2 border-surface hover:shadow-[0_2px_8px_--alpha(var(--color-brand)/35%)] transition-shadow"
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
      className="press flex h-[46px] min-w-0 flex-1 items-center justify-between gap-[4px] rounded-[20px] bg-surface pl-[16px] pr-[8px] no-keys:pr-[16px] shadow-[inset_0_0_0_1px_var(--color-neutral-200)] transition-colors hover:bg-brand/4">
      <span className="flex min-w-0 flex-col items-start whitespace-nowrap">
        <span className="text-body-small-plus font-semibold leading-[16px] text-brand">{trShort(label)}</span>
        <span className="text-caption-plus leading-[14px] text-slate-540">{trShort(sub)}</span>
      </span>
      <Kbd className="!min-w-[16px] !px-[4px] !py-[2px]">{k}</Kbd>
    </button>
  )
}

/* ---------------- tablet: labelled rail 88 wide, and the full menu over the page ---------------- */

/** Icon with its name under it: a finger has no hover to read a tooltip, so every icon says what it is. 48px+ tall. With a mouse, hovering tells its key. */
function RailTile({ item, active, onClick }: { item: Item; active: boolean; onClick: () => void }) {
  const t = TONE[item.tone ?? 'sell'], outline = ICON[item.key]
  return (
    <button data-pill={item.key} onClick={onClick} title={`${item.label} · ${digitOf(item.key)}`} aria-current={active ? 'page' : undefined}
      className={`press relative flex min-h-[48px] max-h-[60px] w-[76px] flex-1 flex-col items-center justify-center gap-[4px] rounded-[14px] ${active ? '' : t.hover}`}>
      <span className="relative block size-[22px]">
        {active ? <TintedIcon src={outline} color={t.ink} size={22} /> : <BuyImg className="block size-[22px]" src={outline} />}
        {item.count && (
          <span className={`${t.count} absolute left-[13px] -top-[6px] flex items-center px-[4px] py-[2px] rounded-[999px] border-2 border-surface`}>
            <span className="font-medium leading-[11px] text-inverse text-caption whitespace-nowrap">{item.count}</span>
          </span>
        )}
      </span>
      <span className={`text-body-small font-medium leading-[14px] whitespace-nowrap ${active ? t.text : 'text-neutral-700'}`}>{item.label}</span>
    </button>
  )
}

function RailAction({ icon, label, k, onClick }: { icon: string; label: string; k?: string; onClick: () => void }) {
  return (
    <button onClick={onClick} title={k && `${label} · ${k}`} className="press flex h-[52px] w-[76px] shrink-0 flex-col items-center justify-center gap-[4px] rounded-[14px] hover:bg-brand-soft">
      <img alt="" className="block size-[20px]" src={icon} />
      <span className="text-body-small font-medium leading-[14px] text-brand whitespace-nowrap">{label}</span>
    </button>
  )
}

function TabletRail({ active, onMenu, onSwitchStore }: { active: SidebarActive; onMenu: () => void; onSwitchStore: () => void }) {
  const { go } = useNav()
  const store = useActiveStore(), { menu, buy } = useMenu()
  const { track, box, animate } = useSlidingPill<HTMLDivElement>(active)
  // short windows (browser bars showing) leave Scan and Quick bill to the menu, so the pages never get squeezed
  const { height, hidden } = useStage(), roomy = height + hidden >= 860
  const tile = (it: Item) => <RailTile key={it.key} item={it} active={active === it.key} onClick={() => go(it.key)} />
  const line = <div className="bg-neutral-200 h-px w-[56px] shrink-0" />
  return (
    <div ref={track} className="relative flex h-full w-full flex-col items-center gap-[8px] py-[8px]">
      <SlidingPill box={box} animate={animate} className="rounded-[14px]" style={{ backgroundColor: RAIL_TONE[toneOf(active)] }} />
      <RailAction icon={A.collapse} label="Menu" onClick={onMenu} />
      <button onClick={() => go('newbill')} title="New bill · B" className="press flex h-[60px] w-[72px] shrink-0 flex-col items-center justify-center gap-[4px] rounded-[16px] bg-brand">
        <img alt="" className="block size-[20px]" src={A.add} />
        <span className="text-body-small font-medium leading-[14px] text-inverse">{trShort('New bill')}</span>
      </button>
      {roomy && (
        <div className="flex shrink-0 flex-col">
          <RailAction icon={A.railScanBarcode} label="Scan item" k="S" onClick={() => { openDirect('scan'); go('newbill') }} />
          <RailAction icon={A.quickBill} label="Quick bill" k="Q" onClick={() => { openDirect('quick'); go('newbill') }} />
        </div>
      )}
      {line}
      {/* nine rows of 48 always fit: the tablet canvas is at least 700 tall (nav.tsx) */}
      <div className="flex min-h-0 flex-1 flex-col items-center">{[...menu, ...buy].map(tile)}</div>
      {line}
      <button type="button" onClick={onSwitchStore} aria-label={`Switch store. Now in ${store.name}`} title={`Switch store · ${macKeys('Alt W')}`}
        className="press relative flex size-[48px] shrink-0 items-center justify-center">
        <span className="flex size-[40px] items-center justify-center overflow-clip rounded-[999px] border-2 border-default bg-brand-subtle">
          <img alt="" className={store.avatar ? 'size-full object-cover' : 'size-[20px]'} src={store.avatar ?? '/figma/sw-store-outline.svg'} />
        </span>
        <span className="absolute right-0 bottom-0 flex size-[22px] items-center justify-center rounded-[999px] border-2 border-surface bg-brand">
          <img alt="" className="size-[12px]" src={A.railSwitch} />
        </span>
      </button>
    </div>
  )
}

/** The desktop sidebar, opened over the page. A tap outside, Esc or picking a page closes it. */
function TabletMenu({ active, onClose, onSwitchStore }: { active: SidebarActive; onClose: () => void; onSwitchStore: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <StagePortal>
      <Overlay onClick={onClose} />
      <nav role="dialog" aria-modal="true" aria-label="Menu" className="drawer-in absolute left-[8px] top-[8px] bottom-[8px] w-[258px] overflow-clip rounded-[20px] bg-surface">
        <Full active={active} onSwitchStore={onSwitchStore} onClose={onClose} />
      </nav>
    </StagePortal>
  )
}

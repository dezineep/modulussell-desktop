// Store details, full screen (mobile 2996:25028 + All store types 2996:25971 on one desktop page).
// The same form is step 2 of onboarding: mode="onboarding" + head renders it inline as one vertical column.
// Left: business name, how you sell, GSTIN. Right: every store type, searchable, pick up to 5.
// Keys: Esc back · Ctrl S save (Enter in onboarding) · type to search store types.
import { leavePage, useUnsaved } from '../../components/ui/discardGuard'
import BackButton from '../../components/ui/BackButton'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { StagePortal } from '../../nav'
import { useActiveStore } from '../../data/activeStore'
import Button from '../../components/ui/Button'
import { SearchField, TextField } from '../../components/ui/Field'
import FilterChips from '../../components/ui/FilterChips'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import StickyCta from '../../components/ui/StickyCta'
import { focusField } from '../../components/ui/arrowFields'
import { finds, tr } from '../../i18n/i18n'
import CategoryTile from '../../components/ui/CategoryTile'
import { patchSettings, useSettingsState } from './settingsState'
import {
  MAX_STORE_TYPES, POPULAR_STORE_TYPES, SELL_AS, STORE_TYPE_CHIPS, STORE_TYPE_GROUPS, isBillingOnly, storeTypeImg, type StoreTypeChip,
} from './storeTypes'

const IMG = { info: '/figma/st-e1d6889c427f77cc.svg' }
/** onboarding shows these first; See all opens every type */
const ONBOARD_POPULAR = [...POPULAR_STORE_TYPES, 'Fruits & Vegetables', 'Meat & Poultry', 'Dairy Products', 'Organic Food Store']
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

export type StoreDraft = { name: string; types: string[]; sellAs: string[]; gstin: string }

export default function StoreDetailsScreen({ mode = 'settings', head, draft, onDraft, onBack, onSaved }: {
  mode?: 'settings' | 'onboarding'
  /** onboarding: the step header; the form then renders inline as one vertical column */
  head?: ReactNode
  /** draft + onDraft (a new store): the form fills and returns this; the current store's details stay as they are */
  draft?: StoreDraft
  onDraft?: (d: StoreDraft) => void
  onBack: () => void
  /** detail line for the toast */
  onSaved: (detail: string) => void
}) {
  const store = useActiveStore()
  const { storeDetails, docs } = useSettingsState()
  const [name, setName] = useState(draft?.name ?? (storeDetails.businessName || store.name))
  const [types, setTypes] = useState<string[]>(draft?.types ?? storeDetails.storeTypes)
  const [sellAs, setSellAs] = useState<string[]>(draft?.sellAs ?? storeDetails.sellAs)
  const [gstin, setGstin] = useState(draft?.gstin ?? docs.gstin)
  const [q, setQ] = useState('')
  const [chip, setChip] = useState<'all' | StoreTypeChip>('all')
  const [full, setFull] = useState(false) // flashes "Pick up to 5" when a 6th is tried
  const searchRef = useRef<HTMLInputElement>(null)
  useUnsaved([name, types, sellAs, gstin], mode === 'onboarding')
  // onboarding shows 2 rows of types (picked first, then popular); See all (or typing) opens the All store types pop-up
  const [all, setAll] = useState(mode !== 'onboarding')
  const showAll = () => { setAll(true); requestAnimationFrame(() => searchRef.current?.focus()) }

  const gstOk = !gstin || GSTIN_RE.test(gstin)
  /** the first thing still to fill, by its aria-label */
  const missing = name.trim().length < 2 ? 'Business name' : !sellAs.length ? 'How you sell' : !types.length ? 'Store types' : !gstOk && 'GSTIN'
  const canSave = !missing
  const onboarding = mode === 'onboarding'

  const groups = useMemo(() => {
    const t = q.trim().toLowerCase()
    return STORE_TYPE_GROUPS
      .filter(g => chip === 'all' || g.chip === chip)
      .map(g => ({ ...g, types: t ? g.types.filter(n => finds(n, t)) : g.types }))
      .filter(g => g.types.length)
  }, [q, chip])

  const toggleType = (n: string) => {
    if (types.includes(n)) { setTypes(ts => ts.filter(x => x !== n)); return }
    if (types.length >= MAX_STORE_TYPES) { setFull(true); setTimeout(() => setFull(false), 1600); return }
    setTypes(ts => [...ts, n])
  }
  const toggleSell = (s: string) => setSellAs(l => (l.includes(s) ? l.filter(x => x !== s) : [...l, s]))

  const save = () => {
    if (missing) { focusField(missing); return }
    if (onDraft) onDraft({ name: name.trim(), types, sellAs, gstin: gstin.trim() })
    else patchSettings(p => ({
      ...p,
      storeDetails: { ...p.storeDetails, businessName: name.trim() === store.name ? '' : name.trim(), storeTypes: types, sellAs },
      docs: { ...p.docs, gstin: gstin.trim() },
    }))
    onSaved(`${name.trim()} · ${types.join(', ')}`)
  }

  const keys = useRef({ save, onBack, all, missing })
  keys.current = { save, onBack, all, missing }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest('input, textarea')
      if (keys.current.all && onboarding) {
        // the All store types pop-up: Esc clears search, then closes; Enter closes (Done)
        if (e.key === 'Escape' || e.key === 'Enter') {
          e.preventDefault(); e.stopImmediatePropagation()
          if (e.key === 'Escape' && typing === searchRef.current && searchRef.current?.value) setQ('')
          else setAll(false)
        } else if (!typing && e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) searchRef.current?.focus()
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation()
        if (typing && (e.target as HTMLInputElement).value && typing === searchRef.current) { setQ(''); return }
        leavePage(keys.current.onBack)
        return
      }
      // Enter on See all or Back presses it; on a tile or chip it continues, or picks it while its group has nothing picked
      const button = (e.target as HTMLElement | null)?.closest('button')
      if (onboarding && e.key === 'Enter' && button && (!button.hasAttribute('aria-pressed') || button.closest('[role="group"]')?.getAttribute('aria-label') === tr(keys.current.missing || ''))) return
      const go = onboarding ? e.key === 'Enter' : (e.ctrlKey || e.metaKey) && e.code === 'KeyS'
      if (go) { e.preventDefault(); e.stopPropagation(); keys.current.save(); return }
      // a letter anywhere off a field starts the store-type search
      if (!typing && e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) showAll()
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [onboarding])

  const nameField = (
      <div className="flex flex-col gap-[8px]">
        <p className="text-[14px] font-medium text-[#646464]">Business name</p>
        <TextField value={name} onChange={setName} placeholder="e.g. Maa Tara Stores" inputProps={{ autoFocus: true, 'aria-label': 'Business name' }} />
        <p className="text-[12px] text-[#8a8989]">Printed on every bill and on your BUY store</p>
      </div>
  )
  const sellField = (
      <div role="group" aria-label="How you sell" className="flex flex-col gap-[8px]">
        <p className="text-[14px] font-medium text-[#646464]">How you sell <span className="text-[12px] font-normal text-[#8a8989]">· Choose all that fit</span></p>
        <FilterChips wrap still options={SELL_AS} value={sellAs as (typeof SELL_AS)[number][]} onChange={toggleSell} />
      </div>
  )
  const moreFields = (
    <>
      <div className="flex flex-col gap-[8px]">
        <p className="text-[14px] font-medium text-[#646464]">GSTIN (optional)</p>
        <TextField value={gstin} onChange={v => setGstin(v.toUpperCase().replace(/\s/g, '').slice(0, 15))} placeholder="15-digit GSTIN"
          className={gstOk ? '' : '!border-[#f20004]'} inputProps={{ 'aria-label': 'GSTIN' }} />
        <p className={`text-[12px] ${gstOk ? 'text-[#8a8989]' : 'text-[#f20004]'}`}>
          {gstOk ? 'Add it to print your GSTIN on tax invoices' : 'GSTIN has 15 characters, like 19ABCDE1234F1Z5'}
        </p>
      </div>

      <div className="flex items-start gap-[8px] rounded-[16px] bg-[#f4f3fc] p-[16px]">
        <img alt="" src={IMG.info} className="size-[16px] shrink-0" />
        <p className="text-[12px] leading-[1.4] text-[#261f8e]">
          Using online payments? Your Razorpay account keeps its own business details. Update them in Razorpay too if you change these.
        </p>
      </div>
    </>
  )
  const fields = (
    <>
    {/* left: the business */}
    <div className={onboarding ? 'flex flex-col gap-[24px]' : 'slim-scrollbar edge-bar flex w-[400px] min-w-[280px] shrink flex-col gap-[24px] overflow-y-auto'}>
      {nameField}
      {sellField}
      {moreFields}
    </div>
    </>
  )
  const fullList = (
    <>
      <SearchField size="popup" inputRef={searchRef} value={q} onChange={setQ}
        placeholder="Search e.g. milk, mobile, salon" ariaLabel="Search store types" />
      <FilterChips wrap options={STORE_TYPE_CHIPS} value={chip} onChange={setChip} />

      <div className="slim-scrollbar edge-bar flex min-h-0 flex-1 flex-col gap-[24px] overflow-y-auto pb-[16px]">
        {groups.map(g => (
          <div key={g.name} className="flex flex-col gap-[8px]">
            <div className="flex items-center text-[12px]">
              <p className="min-w-0 flex-1 font-medium text-black">{g.chip === 'restricted' ? 'Billing only · not allowed with online payments' : g.name}</p>
              <p className="text-[#8a8989]">{g.types.length} {g.types.length === 1 ? 'type' : 'types'}</p>
            </div>
            {g.chip === 'restricted' && (
              <p className="text-[12px] text-[#8a8989]">You can bill these in SELL, but online payments can’t be turned on for them.</p>
            )}
            <div className="flex flex-wrap gap-[16px]">
              {g.types.map(n => {
                const on = types.includes(n)
                return <CategoryTile key={n} item={{ name: n, img: storeTypeImg(n) }} selected={on} checked={on}
                  dim={!on && types.length >= MAX_STORE_TYPES} onClick={() => toggleType(n)} />
              })}
            </div>
          </div>
        ))}
        {!groups.length && (
          <p className="py-[16px] text-[14px] text-[#8a8989]">No store type matches “{q.trim()}”. Try a simpler word like “food” or “repair”.</p>
        )}
      </div>
    </>
  )
  const typesPicker = (
    <>
    {/* right: store types */}
    <div role="group" aria-label="Store types" className={`flex min-w-0 flex-col gap-[16px] ${onboarding ? '' : 'flex-1'}`}>
      <div className="flex items-center gap-[16px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <p className="text-[14px] font-medium text-[#646464]">Store types</p>
          <p className={`text-[12px] transition-colors ${full ? 'text-[#f20004]' : 'text-[#8a8989]'}`}>
            {full ? `You can pick up to ${MAX_STORE_TYPES}. Remove one to add another` : `Pick up to ${MAX_STORE_TYPES}`}
          </p>
        </div>
        <span className="shrink-0 rounded-[15px] bg-[rgba(38,31,142,0.08)] px-[16px] py-[8px] text-[12px] font-medium text-[#261f8e]">
          Selected · {types.length} of {MAX_STORE_TYPES}
        </span>
      </div>
      {onboarding ? (
        <div className="flex flex-wrap gap-[16px]">
          {[...new Set([...types, ...ONBOARD_POPULAR])].slice(0, 13).map(n => {
            const on = types.includes(n)
            return <CategoryTile key={n} item={{ name: n, img: storeTypeImg(n) }} selected={on} checked={on}
              dim={!on && types.length >= MAX_STORE_TYPES} onClick={() => toggleType(n)} />
          })}
          <button type="button" onClick={showAll} className="group press flex w-[89px] shrink-0 flex-col items-center gap-[8px] outline-none">
            <span className="flex size-[70px] items-center justify-center rounded-full border border-[#e4e4e4] bg-[#f4f3fc] transition-colors group-hover:border-[#261f8e] group-focus-visible:border-2 group-focus-visible:border-[#261f8e]">
              <svg viewBox="0 0 24 24" className="size-[24px]" fill="none" stroke="#261f8e" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
            </span>
            <span className="text-[12px] font-medium text-[#424242]">See all</span>
          </button>
        </div>
      ) : fullList}
      {types.some(isBillingOnly) && (
        <p className="flex items-center gap-[8px] text-[12px] text-[#8a8989]"><img alt="" src={IMG.info} className="size-[16px]" />Online payments stay off for billing-only store types</p>
      )}
    </div>
    </>
  )

  if (onboarding) return (
    <>
      {head}
      {nameField}
      {sellField}
      {typesPicker}
      {moreFields}
      {all && (
        <ModalShell width={800} heightClass="h-[720px]" title="All store types" onClose={() => setAll(false)}
          subtitle={full ? `You can pick up to ${MAX_STORE_TYPES}. Remove one to add another` : `Selected ${types.length} of ${MAX_STORE_TYPES}`}
          footer={<PopupFooter hints={[]} actions={<Button keys="Enter" onClick={() => setAll(false)}>Done</Button>} />}>
          {fullList}
        </ModalShell>
      )}
      <StickyCta><Button fill disabled={!canSave} keys="Enter" onClick={save}>Continue</Button></StickyCta>
    </>
  )

  return (
    <StagePortal>
      <div role="dialog" aria-modal aria-label="Store details" className="whole-page z-40 flex flex-col gap-[24px] overflow-hidden p-[32px] animate-[fadeIn_200ms_ease-out]">
        {/* header */}
        <div className="flex shrink-0 items-center gap-[16px]">
          <BackButton onClick={onBack} />
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <h2 className="text-[20px] font-medium leading-[1.2] text-black">Store details</h2>
            <p className="text-[12px] leading-[1.2] text-[#8b8b8b]">Name, store type, how you sell and GSTIN</p>
          </div>
          <div className="flex shrink-0 items-center gap-[8px]">
            <Button size="md" variant="secondary" onClick={() => leavePage(onBack)}>Cancel</Button>
            <Button size="md" disabled={!canSave} keys="Ctrl S" onClick={save}>Save changes</Button>
          </div>
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 gap-[32px]">
          {fields}

          <div className="w-px shrink-0 bg-[#e4e4e4]" />

          {typesPicker}
        </div>
      </div>
    </StagePortal>
  )
}

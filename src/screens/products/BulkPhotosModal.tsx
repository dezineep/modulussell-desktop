// Add photos to many ticked products, walking along the shelf: one row is marked, the next photo from the phone goes to it, and
// the mark moves to the next product without a photo. Saved as they come; × on a new photo takes it back.
// Variants are listed under their product, one row for each look (Black: S, M, L, XL), as sizes share a photo.
// Keys: ↑ ↓ move the mark · Enter choose from this computer · / search · Ctrl Enter or Esc close.
import { useEffect, useMemo, useRef, useState } from 'react'
import { usePhoneStatus } from '../../components/PhoneLink'
import { showPhoneLink } from '../../components/phoneScanner'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import { SearchField } from '../../components/ui/Field'
import FilterChips from '../../components/ui/FilterChips'
import { LazyRows } from '../../components/ui/LazyBlock'
import ModalShell from '../../components/ui/ModalShell'
import PhotoArt from '../../components/ui/PhotoArt'
import PopupFooter from '../../components/ui/PopupFooter'
import { usePhotoPick } from '../../components/ui/usePhotoPick'
import { nextWithout } from '../../data/photoTurn'
import { Tag } from './addproduct/parts/ui'
import { Thumb } from './addproduct/variants/bits'
import { looksOf, mainPhotos, type Look, type Product } from './data'
import { withPhotos } from './fromDraft'
import { ItemCell } from './sheetRows'

type Filter = 'all' | 'none' | 'has'
/** a product, or one look of its variants */
type Row = { key: string; p: Product; look?: Look }
/** a photo added here, and how to take it back */
type Added = { key: string; url: string; undo: (p: Product) => Product }
const ROW = 77

const rowsOf = (p: Product): Row[] => [{ key: p.id, p }, ...looksOf(p).map(look => ({ key: `${p.id}/${look.ids[0]}`, p, look }))]
const hasPhoto = (r: Row) => (r.look ? !!r.look.img : mainPhotos(r.p).length > 0)

export default function BulkPhotosModal({ products, onChange, onClose }: {
  products: Product[]; onChange: (id: string, to: (p: Product) => Product) => void; /** `n`: products that got photos */ onClose: (n: number) => void
}) {
  const connected = usePhoneStatus() === 'on'
  const [q, setQ] = useState('')
  /** the chip picked, with the products it had then: a row does not vanish once it has its photo */
  const [only, setOnly] = useState<{ chip: Filter; ids: Set<string> } | null>(null)
  const [added, setAdded] = useState<Added[]>([])
  const list = useRef<HTMLDivElement>(null)

  const find = q.trim().toLowerCase()
  const all = useMemo(() => products.flatMap(rowsOf), [products])
  const rows = all.filter(r => (!only || only.ids.has(r.p.id)) && (r.p.name.toLowerCase().includes(find) || r.look?.values.join(' ').toLowerCase().includes(find)))
  const bare = products.filter(p => !mainPhotos(p).length)
  const [mark, setMark] = useState(() => (bare[0] ?? products[0])?.id ?? '')
  const at = Math.max(0, rows.findIndex(r => r.key === mark)), now = rows[at] as Row | undefined

  /** where the next photo goes: the next variant without one, then the next product without one; when every product has one, the row below */
  const next = (from: Row): Row => {
    const own = from.look && nextWithout(rows.slice(at + 1).filter(r => r.look && r.p.id === from.p.id), -1, hasPhoto)
    const others = rows.filter(r => !r.look), here = others.findIndex(r => r.p.id === from.p.id)
    return own || nextWithout(others, here, r => r.p.id === from.p.id || hasPhoto(r)) || (hasPhoto(from) && others[here + 1]) || from
  }
  const put = (urls: string[]) => {
    if (!now) return
    showPhoneLink(false)
    const { p, look, key } = now
    if (look) {
      const url = urls[0], ids = new Set(look.ids), was = new Map(p.variants?.map(v => [v.id, v.img]))
      const paint = (img: (id: string) => string | undefined) => (x: Product): Product => ({ ...x, variants: x.variants?.map(v => (ids.has(v.id) ? { ...v, img: img(v.id) } : v)) })
      onChange(p.id, paint(() => url))
      setAdded(a => [...a.filter(x => x.key !== key), { key, url, undo: paint(id => was.get(id)) }]) // a variant has one photo: the new one takes its place
    } else {
      onChange(p.id, x => withPhotos(x, [...mainPhotos(x), ...urls]))
      setAdded(a => [...a, ...urls.map(url => ({ key, url, undo: (x: Product) => withPhotos(x, mainPhotos(x).filter(u => u !== url)) }))])
    }
    setMark(next(now).key)
  }
  const photo = usePhotoPick(put, { auto: true })
  const upload = (r: Row) => { setMark(r.key); photo.browse(!!r.look) }
  const takeBack = (r: Row, x: Added) => { onChange(r.p.id, x.undo); setAdded(a => a.filter(y => y !== x)); setMark(r.key) }
  const close = () => onClose(new Set(added.map(x => x.key.split('/')[0])).size)

  useEffect(() => { list.current?.querySelector('[data-mark]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [mark])

  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = e => {
    if (document.querySelectorAll('[data-overlay]').length > 1) return // the crop pop-up or Connect phone is over it
    const el = e.target as HTMLElement, typing = el instanceof HTMLInputElement, run = (f: () => void) => { e.preventDefault(); e.stopPropagation(); f() }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') return run(close)
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const by = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (by && rows.length) return run(() => { el.blur(); setMark(rows[typing ? 0 : Math.min(rows.length - 1, Math.max(0, at + by))].key) })
    if (e.key === 'Enter' && now && (el.tagName !== 'BUTTON' || el.closest('[data-upload]'))) return run(() => { if (!e.repeat) upload(now) })
    if (e.key === '/' && !typing) return run(() => list.current?.closest('[aria-modal]')?.querySelector('input')?.focus())
  }
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', on, true)
    return () => window.removeEventListener('keydown', on, true)
  }, [])

  const pickChip = (chip: Filter) => {
    const ids = products.filter(p => (chip === 'has') === mainPhotos(p).length > 0).map(p => p.id)
    setOnly(chip === 'all' ? null : { chip, ids: new Set(ids) })
    setMark(chip === 'all' ? bare[0]?.id ?? mark : ids[0] ?? mark)
  }
  const chips: { id: Filter; label: string }[] = [
    { id: 'all', label: `All ${products.length}` }, { id: 'none', label: `No photo ${bare.length}` }, { id: 'has', label: `Has photo ${products.length - bare.length}` },
  ]

  const row = (r: Row) => {
    const { p, look, key } = r, on = r === now, main = mainPhotos(p), mine = added.filter(x => x.key === key)
    const name = [p.name, ...(look?.values ?? [])].join(' ')
    return (
      <div key={key}>
        <DottedLine />
        <div data-mark={on || undefined} aria-current={on || undefined} onClick={() => setMark(key)}
          className={`flex h-[76px] cursor-pointer items-center gap-[16px] rounded-[16px] pr-[16px] transition-colors ${look ? 'pl-[40px]' : 'pl-[16px]'} ${on ? 'bg-brand-tint' : 'hover:bg-brand-subtle'}`}>
          <div className="min-w-0 flex-1">
            <ItemCell photo={<Thumb size={48} src={look ? look.img ?? main[0] : main[0]} />} name={p.name} values={look?.values}>
              <div className="flex items-center gap-[8px] whitespace-nowrap">
                {!!look?.shared.length && <p className="truncate text-body-small text-tertiary">{look.shared.join(', ')}</p>}
                {look ? <p className="text-body-small text-tertiary">{look.img ? 'Has its own photo' : 'Uses the product photo'}</p>
                  : main.length ? <Tag tone="green">{main.length === 1 ? '1 photo' : `${main.length} photos`}</Tag> : <Tag tone="red">No photo</Tag>}
                {on && connected && <p className="text-body-small font-medium text-brand">{!hasPhoto(r) ? 'Next photo comes here' : look ? 'Next photo replaces this one' : 'Next photo is added to these'}</p>}
              </div>
            </ItemCell>
          </div>
          {mine.slice(-3).map(x => (
            <span key={x.url} className="add-in relative size-[48px] shrink-0">
              <Thumb size={48} src={x.url} />
              <button type="button" aria-label={`Remove new photo of ${name}`} title="Remove" onClick={e => { e.stopPropagation(); takeBack(r, x) }}
                className="press absolute -right-[8px] -top-[8px] flex size-[24px] items-center justify-center rounded-full border border-default bg-surface">
                <img alt="" src="/icons/close.svg" className="size-[16px]" />
              </button>
            </span>
          ))}
          <span data-upload onClick={e => e.stopPropagation()}><Button variant="secondary" keys={on ? 'Enter' : undefined} aria-label={`Upload photo of ${name}`} onClick={() => upload(r)}>Upload</Button></span>
        </div>
      </div>
    )
  }

  return (
    <ModalShell width={760} heightClass="h-[680px]" gapClass="gap-[16px]" fits onClose={close} title="Add photos"
      subtitle={`${products.length === 1 ? '1 product' : `${products.length} products`} · ${bare.length ? `${bare.length} without a photo` : 'all have a photo'}`}
      footer={<PopupFooter hints={[{ k: ['↑', '↓'], label: 'Move' }]} actions={<Button keys="Ctrl Enter" onClick={close}>Done</Button>} />}>
      {photo.popup}
      <div className="flex min-h-0 w-full flex-1 flex-col gap-[16px]">
        <div className="flex shrink-0 items-center gap-[16px] rounded-[16px] bg-brand-subtle p-[16px]">
          <PhotoArt width={96} />
          <div className="flex min-w-0 flex-1 flex-col gap-[4px] leading-[1.4]">
            <p className="text-body-medium font-medium text-default">{connected ? 'Take photos one by one on your phone' : 'Take the photos with your phone'}</p>
            <p className="text-body-small text-tertiary">Each photo goes to the marked product, then the next one is marked.</p>
          </div>
          {!connected && <span data-connect-phone><Button variant="secondary" keys="Ctrl B" onClick={() => showPhoneLink(true)}>Connect phone</Button></span>}
        </div>
        {products.length > 6 && <SearchField size="popup" value={q} onChange={setQ} placeholder="Search products or variants" />}
        {products.length > 1 && <FilterChips options={chips} value={only?.chip ?? 'all'} onChange={pickChip} />}
        <div ref={list} className="slim-scrollbar edge-bar flex min-h-0 w-full flex-1 flex-col overflow-y-auto">
          {!rows.length && <p className="py-[24px] text-center text-body-medium text-tertiary">{find ? `Nothing matches “${q}”` : only?.chip === 'none' ? 'Every product has a photo' : 'No photos yet'}</p>}
          <LazyRows count={rows.length} hi={at} size={12} height={n => n * ROW}>{(from, to) => rows.slice(from, to).map(row)}</LazyRows>
        </div>
      </div>
    </ModalShell>
  )
}

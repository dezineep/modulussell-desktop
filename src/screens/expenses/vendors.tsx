// Vendor picker for the 19m "Stock purchase" expense: vendor field, 4d2-style dropdown, "Add new vendor" pop-up.
// Moved here from products/addproduct/stock when vendors were removed from Add product (no vendors / PO there).
import { Fragment, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { moveByArrow } from '../../components/ui/arrowFields'
import { SearchField } from '../../components/ui/Field'
import { addVendor } from '../vendors/vendorsState'
import { ic } from '../products/addproduct/stock/assets'
import { Button, Dashed, Field, Label, Popup, Radio, Sep, useKeys } from '../products/addproduct/stock/parts'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export const VENDORS: Vendor[] = [
  { id: 'sea', name: 'Sea Catch Fisheries', area: 'Howrah Fish Market', phone: '+91-98744 30112', products: 9 },
  { id: 'sharma', name: 'Sharma Distributors', area: 'Burrabazar', phone: '+91-98300 12345', products: 14 },
  { id: 'amul', name: 'Amul Dairy Agency', area: 'Salt Lake', phone: '+91-90510 44321', products: 6 },
  { id: 'gupta', name: 'Gupta Wholesale', area: 'Sealdah', phone: '+91-98744 20981', products: 3 },
]

export type Vendor = { id: string; name: string; area: string; phone: string; products: number }
export function VendorField({ vendor, open, onClick, label = true, children }: {
  vendor: Vendor | null; open?: boolean; onClick: () => void; label?: boolean; children?: ReactNode
}) {
  return (
    <div className="relative flex w-full flex-col gap-[4px]">
      {label && <Label text="Vendor" optional />}
      <button type="button" onClick={onClick}
        className={cx('flex w-full items-center gap-[8px] rounded-[20px] bg-white px-[16px] text-left',
          vendor ? 'py-[12px]' : 'py-[15px]', open ? 'border-[1.5px] border-[#261f8e]' : 'border border-[#e4e4e4]')}>
        {vendor ? (
          <>
            <img alt="" src={ic.store} className="block size-[24px] shrink-0" />
            <div className="flex min-w-px flex-1 flex-col gap-[2px] leading-[1.2] whitespace-nowrap">
              <p className="text-[15px] font-medium text-black">{vendor.name}</p>
              <p className="text-[11px] text-[#8a8989]">{vendor.area}</p>
            </div>
          </>
        ) : <p className="min-w-px flex-1 text-[16px] leading-[1.2] text-[rgba(43,43,43,0.35)]">Select vendor</p>}
        <img alt="" src={ic.arrowDown} className={cx('block size-[18px] shrink-0 transition-transform', open && 'rotate-180')} />
      </button>
      {children}
    </div>
  )
}

/** Open list: type to search, ↑ ↓ move, Enter picks, Esc closes only the list (`data-menu` keeps the form's own keys quiet). */
export function VendorDropdown({ vendors, selectedId, onPick, onClear, onAddNew, onClose }: {
  vendors: Vendor[]; selectedId: string | null; onPick: (v: Vendor) => void; onClear: () => void; onAddNew: () => void; onClose: () => void
}) {
  const [q, setQ] = useState('')
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      e.preventDefault(); e.stopPropagation()
      closeRef.current()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])
  const list = vendors.filter(v => (v.name + v.phone).toLowerCase().includes(q.trim().toLowerCase()))
  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key.startsWith('Arrow')) { moveByArrow(e); e.stopPropagation() }
    else if (e.key === 'Enter' && e.target instanceof HTMLInputElement) { e.preventDefault(); if (list[0]) onPick(list[0]) }
  }
  return (
    <div data-menu onKeyDown={onKeyDown}
      className="pop-in absolute left-0 top-[calc(100%+6px)] z-10 flex w-full flex-col gap-[8px] rounded-[15px] border border-[#e4e4e4] bg-white p-[12px] shadow-[0px_8px_24px_0px_rgba(0,0,0,0.08)]">
      <SearchField autoFocus size="popup" value={q} onChange={setQ} placeholder="Search by name or phone number" />
      <div className="flex w-full flex-col">
        {list.map((v, i) => (
          <Fragment key={v.id}>
            {i > 0 && <Dashed />}
            <button type="button" onClick={() => onPick(v)} className="-mx-[8px] flex w-[calc(100%+16px)] items-center gap-[12px] rounded-[12px] px-[8px] py-[12px] text-left outline-none hover:bg-[#eeedfb] focus-visible:bg-[#eeedfb]">
              <Radio on={v.id === selectedId} />
              <div className="flex min-w-px flex-1 flex-col gap-[2px] leading-[1.2] whitespace-nowrap">
                <p className="text-[16px] font-medium text-[#656565]">{v.name}</p>
                <p className="text-[12px] text-[#8a8989]">{v.phone}</p>
              </div>
              <p className="shrink-0 text-[12px] leading-[1.2] whitespace-nowrap text-[#8a8989]">{v.products} products</p>
            </button>
          </Fragment>
        ))}
        {list.length === 0 && <p className="py-[12px] text-[13px] text-[#8a8989]">No vendor matches “{q}”</p>}
      </div>
      <Sep />
      <div className="flex w-full items-start gap-[8px]">
        <button type="button" onClick={onClear}
          className="flex items-center justify-center rounded-[30px] border border-[#e20013] bg-white px-[20px] py-[10px] text-[14px] font-medium leading-[1.2] text-[#e20013]">
          Clear Vendor
        </button>
        <button type="button" onClick={onAddNew}
          className="flex items-center justify-center gap-[6px] rounded-[30px] border border-[#261f8e] bg-white px-[20px] py-[10px] text-[14px] font-medium leading-[1.2] text-[#261f8e]">
          <img alt="" src={ic.plus} className="block size-[16px]" />
          Add New Vendor
        </button>
      </div>
    </div>
  )
}

export function AddVendorPopup({ onClose, onSave, x = 460, y = 279 }: {
  onClose: () => void; onSave: (v: Vendor) => void; x?: number; y?: number
}) {
  const [f, setF] = useState({ name: 'Bose Fish Traders', phone: '98311 45678', area: 'Howrah', gst: '' })
  const set = (k: keyof typeof f) => (v: string) => setF(s => ({ ...s, [k]: v }))
  const save = () => {
    if (!f.name.trim()) return
    addVendor({ name: f.name.trim(), phone: f.phone, area: f.area, gstin: f.gst })
    onSave({ id: 'v' + Date.now(), name: f.name.trim(), area: f.area, phone: f.phone ? '+91-' + f.phone : '', products: 0 })
  }
  useKeys(true, { esc: onClose, ctrlEnter: save })
  return (
    <Popup x={x} y={y} w={520} title="Add new vendor" subtitle="Who you buy this stock from" onClose={onClose}
      hints={[{ k: 'Esc', label: 'Cancel' }]}
      actions={<>
        <Button variant="secondary" size="md" onClick={onClose}>Cancel</Button>
        <Button size="md" onClick={save}>Save vendor</Button>
      </>}>
      <div className="flex w-full flex-col gap-[16px]">
        <Field label="Vendor Name" required value={f.name} onChange={set("name")} autoFocus className="h-[80px] w-full" />
        <div className="flex w-full gap-[16px]">
          <Field label="Phone" optional value={f.phone} onChange={set('phone')} className="min-w-px flex-1" />
          <Field label="Area / City" optional value={f.area} onChange={set('area')} className="min-w-px flex-1" />
        </div>
        <Field label="GSTIN" optional value={f.gst} onChange={set('gst')} placeholder="e.g. 19ABCPS1234K1Z5" />
      </div>
    </Popup>
  )
}

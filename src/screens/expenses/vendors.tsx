// Vendor picker for the 19m "Stock purchase" expense: vendor field, 4d2-style dropdown, "Add new vendor" pop-up.
// Moved here from products/addproduct/stock when vendors were removed from Add product (no vendors / PO there).
import { Fragment, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { moveByArrow } from '../../components/ui/arrowFields'
import DottedLine from '../../components/ui/DottedLine'
import { SearchField, SelectField } from '../../components/ui/Field'
import type { Vendor } from '../vendors/data'
import { addVendor } from '../vendors/vendorsState'
import { ic } from '../products/addproduct/stock/assets'
import { Button, Field, Popup, Radio, Sep, useKeys } from '../products/addproduct/stock/parts'

export function VendorField({ vendor, open, onClick, children }: { vendor: Vendor | null; open?: boolean; onClick: () => void; children?: ReactNode }) {
  return (
    <div className="relative w-full">
      <SelectField icon={vendor ? ic.store : undefined} muted={!vendor} open={open} onClick={onClick}
        value={vendor ? <span className="flex items-baseline gap-[8px]"><span className="truncate">{vendor.name}</span><span className="shrink-0 text-[13px] text-[#737373]">{vendor.area}</span></span> : 'Select vendor'} />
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
      className="pop-in absolute left-0 top-[calc(100%+8px)] z-10 flex w-full flex-col gap-[8px] rounded-[15px] border border-[#e4e4e4] bg-white p-[16px] shadow-[0px_8px_24px_0px_rgba(0,0,0,0.08)]">
      <SearchField autoFocus size="popup" value={q} onChange={setQ} placeholder="Search by name or phone number" />
      <div className="flex w-full flex-col">
        {list.map((v, i) => (
          <Fragment key={v.id}>
            {i > 0 && <DottedLine />}
            <button type="button" onClick={() => onPick(v)} className="-mx-[8px] flex w-[calc(100%+16px)] items-center gap-[8px] rounded-[12px] p-[8px] text-left outline-none hover:bg-[#eeedfb] focus-visible:bg-[#eeedfb]">
              <Radio on={v.id === selectedId} />
              <div className="flex min-w-px flex-1 flex-col gap-[2px] leading-[1.2] whitespace-nowrap">
                <p className="text-[14px] font-medium text-black">{v.name}</p>
                <p className="text-[12px] text-[#8a8989]">{v.phone}</p>
              </div>
              <p className="shrink-0 text-[12px] leading-[1.2] whitespace-nowrap text-[#8a8989]">{v.productsCount} products</p>
            </button>
          </Fragment>
        ))}
        {list.length === 0 && <p className="py-[12px] text-[13px] text-[#8a8989]">No vendor matches “{q}”</p>}
      </div>
      <Sep />
      <div className="flex w-full items-start gap-[8px]">
        <Button variant="secondary" onClick={onClear}>Clear vendor</Button>
        <Button variant="secondary" onClick={onAddNew}>Add new vendor</Button>
      </div>
    </div>
  )
}

export function AddVendorPopup({ onClose, onSave, x = 460, y = 279 }: {
  onClose: () => void; onSave: (v: Vendor) => void; x?: number; y?: number
}) {
  const [f, setF] = useState({ name: '', phone: '', area: '', gst: '' })
  const set = (k: keyof typeof f) => (v: string) => setF(s => ({ ...s, [k]: v }))
  const save = () => {
    if (!f.name.trim()) return
    onSave(addVendor({ name: f.name.trim(), phone: f.phone, area: f.area, gstin: f.gst }))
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
        <Field label="Vendor Name" required value={f.name} onChange={set("name")} autoFocus className="w-full" />
        <div className="flex w-full gap-[16px]">
          <Field label="Phone" optional value={f.phone} onChange={set('phone')} className="min-w-px flex-1" />
          <Field label="Area / City" optional value={f.area} onChange={set('area')} className="min-w-px flex-1" />
        </div>
        <Field label="GSTIN" optional value={f.gst} onChange={set('gst')} placeholder="e.g. 19ABCPS1234K1Z5" />
      </div>
    </Popup>
  )
}

// Vendor picker for the 19m "Stock purchase" expense: vendor field, 4d2-style dropdown (adding one opens the shared New vendor sheet).
// Moved here from products/addproduct/stock when vendors were removed from Add product (no vendors / PO there).
import { Fragment, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { moveByArrow } from '../../components/ui/arrowFields'
import DottedLine from '../../components/ui/DottedLine'
import { SearchField, SelectField } from '../../components/ui/Field'
import type { Vendor } from '../vendors/data'
import { ic } from '../products/addproduct/stock/assets'
import { Button, Radio, Sep } from '../products/addproduct/stock/parts'

export function VendorField({ vendor, open, onClick, children }: { vendor: Vendor | null; open?: boolean; onClick: () => void; children?: ReactNode }) {
  return (
    <div className="relative w-full">
      <SelectField icon={vendor ? ic.store : undefined} muted={!vendor} open={open} onClick={onClick}
        value={vendor ? <span className="flex items-baseline gap-[8px]"><span className="truncate">{vendor.name}</span><span className="shrink-0 text-body-small-plus text-tertiary">{vendor.area}</span></span> : 'Select vendor'} />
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
      className="pop-in absolute left-0 top-[calc(100%+8px)] z-10 flex w-full flex-col gap-[8px] rounded-[15px] border border-default bg-surface p-[16px] shadow-[0px_8px_24px_0px_--alpha(var(--color-black)/8%)]">
      <SearchField autoFocus size="popup" value={q} onChange={setQ} placeholder="Search by name or phone number" />
      <div className="flex w-full flex-col">
        {list.map((v, i) => (
          <Fragment key={v.id}>
            {i > 0 && <DottedLine />}
            <button type="button" onClick={() => onPick(v)} className="-mx-[8px] flex w-[calc(100%+16px)] items-center gap-[8px] rounded-[12px] p-[8px] text-left outline-none hover:bg-brand-tint focus-visible:bg-brand-tint">
              <Radio on={v.id === selectedId} />
              <div className="flex min-w-px flex-1 flex-col gap-[2px] leading-[1.2] whitespace-nowrap">
                <p className="text-body-medium font-medium text-ink">{v.name}</p>
                <p className="text-body-small text-muted">{v.phone}</p>
              </div>
              <p className="shrink-0 text-body-small leading-[1.2] whitespace-nowrap text-muted">{v.productsCount} products</p>
            </button>
          </Fragment>
        ))}
        {list.length === 0 && <p className="py-[12px] text-body-small-plus text-muted">No vendor matches “{q}”</p>}
      </div>
      <Sep />
      <div className="flex w-full items-start gap-[8px]">
        <Button variant="secondary" onClick={onClear}>Clear vendor</Button>
        <Button variant="secondary" onClick={onAddNew}>Add new vendor</Button>
      </div>
    </div>
  )
}

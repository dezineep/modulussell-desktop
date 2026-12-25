// 24a · Add new vendor (Figma 5753:145290) — also reused for Edit vendor from Vendor details.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/Field'
import { Keys } from '../../components/ui/Kbd'
import ModalShell from '../../components/ui/ModalShell'
import { macKeys } from '../../components/platform'
import { products as shop } from '../products/store'
import type { Vendor } from './data'
import type { Supply, VendorInput } from './vendorsState'

const VendorProductsPicker = lazy(() => import('./VendorProductsPicker'))

export default function AddVendorModal({
  initial,
  onClose,
  onSave,
}: {
  initial?: Vendor
  onClose: () => void
  onSave: (input: VendorInput) => void
}) {
  const editing = !!initial
  const [name, setName] = useState(initial?.name ?? '')
  const [phone, setPhone] = useState(() => (initial?.phone ?? '').replace(/^\+91\s*-?\s*/, ''))
  const [area, setArea] = useState(initial?.area ?? '')
  const [gstin, setGstin] = useState(initial?.gstin ?? '')
  const [products, setProducts] = useState<Supply[]>([])
  const [choosing, setChoosing] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)

  const phoneDigits = phone.replace(/\D/g, '')
  const valid = name.trim().length > 0 && phoneDigits.length >= 10

  const submitRef = useRef<() => void>(() => {})
  const choosingRef = useRef(choosing)
  choosingRef.current = choosing
  submitRef.current = () => {
    if (!valid) return
    onSave({ name: name.trim(), phone: phone.trim(), area: area.trim(), gstin: gstin.trim(), products })
  }

  useEffect(() => {
    const t = setTimeout(() => nameRef.current?.focus(), 40)
    const onKey = (e: KeyboardEvent) => {
      if (choosingRef.current) return // the product sheet has the keys
      if (!editing && e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyA') {
        e.preventDefault()
        e.stopPropagation()
        setChoosing(true)
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        e.stopPropagation()
        submitRef.current()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [])

  return (
    <ModalShell
      title={editing ? 'Edit vendor' : 'Add new vendor'}
      subtitle={editing ? 'Update vendor contact and GST details' : 'Who you buy stock from'}
      width={640}
      onClose={onClose}
      footer={
        <div className="flex gap-[8px] w-full">
          <Button fill variant="secondary" keys="Esc" onClick={onClose}>
            Cancel
          </Button>
          <Button
            fill
            keys={macKeys('Ctrl Enter')}
            disabled={!valid}
            onClick={() => submitRef.current()}
          >
            {editing ? 'Save changes' : 'Save vendor'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-[16px] w-full">
        <div className="flex flex-col gap-[4px] w-full">
          <label className="font-medium leading-[1.2] text-primary text-body-medium tracking-[-0.28px]">
            Vendor name *
          </label>
          <TextField
            inputRef={nameRef}
            value={name}
            onChange={setName}
            placeholder="Kolkata Mithai Wholesale"
          />
        </div>

        <div className="flex gap-[16px] w-full">
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <label className="font-medium leading-[1.2] text-primary text-body-medium tracking-[-0.28px]">
              Phone number *
            </label>
            <TextField
              prefix={<span className="text-neutral-700 text-body-medium shrink-0">+91</span>}
              value={phone}
              onChange={v => setPhone(v.replace(/[^\d\s-]/g, '').slice(0, 12))}
              placeholder="Enter mobile number"
              inputProps={{ inputMode: 'tel' }}
            />
          </div>
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <label className="font-medium leading-[1.2] text-primary text-body-medium tracking-[-0.28px]">
              Area / City (optional)
            </label>
            <TextField
              value={area}
              onChange={setArea}
              placeholder="e.g. Burrabazar"
            />
          </div>
        </div>

        <div className="flex flex-col gap-[4px] w-full">
          <label className="font-medium leading-[1.2] text-primary text-body-medium tracking-[-0.28px]">
            GSTIN (optional)
          </label>
          <TextField
            value={gstin}
            onChange={v => setGstin(v.toUpperCase().slice(0, 15))}
            placeholder="e.g. 19ABCPS1234K1Z5"
          />
          <p className="font-normal leading-[1.2] text-muted text-body-small tracking-[-0.24px]">
            Shown on purchase orders you send this vendor
          </p>
        </div>

        {/* an existing vendor's products are changed on its Products tab */}
        {!editing && (
          <div className="flex flex-col gap-[4px] w-full">
            <div className="flex items-center justify-between gap-[8px] w-full">
              <p className="font-medium leading-[1.2] text-primary text-body-medium tracking-[-0.28px]">
                Products you buy from them (optional)
              </p>
              <Keys k={['Alt', 'A']} />
            </div>
            <SelectField
              muted={!products.length}
              onClick={() => setChoosing(true)}
              value={products.length ? <ChosenNames ids={products.map(p => p.id)} /> : 'Choose products'}
            />
          </div>
        )}
      </div>
      {choosing && (
        <Suspense fallback={null}>
          <VendorProductsPicker value={products} onClose={() => setChoosing(false)} onSave={list => { setProducts(list.map(s => ({ ...s, price: s.price ?? products.find(p => p.id === s.id)?.price }))); setChoosing(false) }} />
        </Suspense>
      )}
    </ModalShell>
  )
}

/** "12 products" and the first names */
function ChosenNames({ ids }: { ids: string[] }) {
  const names = ids.slice(0, 5).flatMap(id => shop.get().find(p => p.id === id)?.name ?? [])
  return (
    <span className="flex items-baseline gap-[8px]">
      <span className="shrink-0">{ids.length} {ids.length === 1 ? 'product' : 'products'}</span>
      <span className="truncate text-body-small-plus text-tertiary">{names.join(', ')}</span>
    </span>
  )
}

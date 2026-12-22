// 24a · Add new vendor (Figma 5753:145290) — also reused for Edit vendor from Vendor details.
import { useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import ModalShell from '../../components/ui/ModalShell'
import { macKeys } from '../../components/platform'
import type { Vendor } from './data'
import type { VendorInput } from './vendorsState'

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
  const nameRef = useRef<HTMLInputElement>(null)

  const phoneDigits = phone.replace(/\D/g, '')
  const valid = name.trim().length > 0 && phoneDigits.length >= 10

  const submitRef = useRef<() => void>(() => {})
  submitRef.current = () => {
    if (!valid) return
    onSave({ name: name.trim(), phone: phone.trim(), area: area.trim(), gstin: gstin.trim() })
  }

  useEffect(() => {
    const t = setTimeout(() => nameRef.current?.focus(), 40)
    const onKey = (e: KeyboardEvent) => {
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
          <label className="font-medium leading-[1.2] text-[#111] text-[14px] tracking-[-0.28px]">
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
            <label className="font-medium leading-[1.2] text-[#111] text-[14px] tracking-[-0.28px]">
              Phone number *
            </label>
            <TextField
              prefix={<span className="text-[#5f5f5f] text-[14px] shrink-0">+91</span>}
              value={phone}
              onChange={v => setPhone(v.replace(/[^\d\s-]/g, '').slice(0, 12))}
              placeholder="Enter mobile number"
              inputProps={{ inputMode: 'tel' }}
            />
          </div>
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <label className="font-medium leading-[1.2] text-[#111] text-[14px] tracking-[-0.28px]">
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
          <label className="font-medium leading-[1.2] text-[#111] text-[14px] tracking-[-0.28px]">
            GSTIN (optional)
          </label>
          <TextField
            value={gstin}
            onChange={v => setGstin(v.toUpperCase().slice(0, 15))}
            placeholder="e.g. 19ABCPS1234K1Z5"
          />
          <p className="font-normal leading-[1.2] text-[#8a8989] text-[12px] tracking-[-0.24px]">
            Shown on purchase orders you send this vendor
          </p>
        </div>
      </div>
    </ModalShell>
  )
}

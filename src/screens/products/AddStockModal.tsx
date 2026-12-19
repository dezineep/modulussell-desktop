import { useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import Checkbox from '../../components/ui/Checkbox'
import { FrameBox, StagePortal } from '../../nav'
import Overlay from '../../components/ui/Overlay'
import CloseButton from '../../components/ui/CloseButton'
import { useExit } from '../../components/ui/useExit'
import Kbd from '../../components/ui/Kbd'
import type { Product, VariantOption } from './data'

type Props = {
  product: Product
  onUpdateSingle: (productId: string, addedStock: number, newPurchasePrice?: number) => void
  onUpdateVariants: (productId: string, additions: Record<string, number>) => void
  onSwitchBatchWise?: () => void
  onClose: () => void
}

export default function AddStockModal({
  product: p,
  onUpdateSingle,
  onUpdateVariants,
  onSwitchBatchWise,
  onClose,
}: Props) {
  const [closing, close] = useExit(onClose)
  const variants = p.variants && p.variants.length > 0 ? p.variants : null
  const unitDisplay = p.unit === 'pc' ? 'pcs' : p.unit.toLowerCase()

  // Single state
  const [addQty, setAddQty] = useState('5')
  const [purchasePrice, setPurchasePrice] = useState(p.costNum != null ? String(p.costNum) : '')

  // Variants state
  const [selectMode, setSelectMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkAdd, setBulkAdd] = useState('5')
  const [perVariantAdd, setPerVariantAdd] = useState<Record<string, string>>({})

  const closeRef = useRef(close)
  closeRef.current = close
  const submitRef = useRef<() => void>(() => {})

  const submit = () => {
    if (!variants) {
      const added = Math.max(0, Number(addQty) || 0)
      const costParsed = purchasePrice.trim() ? Number(purchasePrice) : undefined
      onUpdateSingle(p.id, added, costParsed)
      close()
      return
    }
    const map: Record<string, number> = {}
    if (selectMode) {
      const amt = Math.max(0, Number(bulkAdd) || 0)
      selectedIds.forEach(id => { map[id] = amt })
    } else {
      variants.forEach(v => {
        const n = Number(perVariantAdd[v.id] || 0)
        if (n > 0) map[v.id] = n
      })
    }
    onUpdateVariants(p.id, map)
    close()
  }

  submitRef.current = submit

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current() }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submitRef.current() }
      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && document.activeElement instanceof HTMLInputElement) { // Enter: next field, then save
        const box = document.activeElement.closest('[role="dialog"], [aria-modal], form') ?? document.body
        const fields = [...box.querySelectorAll<HTMLInputElement>('input:not([type=checkbox]):not([type=radio]):not([disabled])')]
        const i = fields.indexOf(document.activeElement)
        e.preventDefault(); e.stopPropagation()
        if (i >= 0 && i < fields.length - 1) fields[i + 1].focus(); else submitRef.current()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  const currentStock = p.stock ?? 0
  const addedSingle = Math.max(0, Number(addQty) || 0)
  const afterStock = currentStock + addedSingle

  const toggleVarSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const splitIndex = variants ? Math.ceil(variants.length / 2) : 0
  const col1 = variants ? variants.slice(0, splitIndex) : []
  const col2 = variants ? variants.slice(splitIndex) : []

  const renderVariantRow = (v: VariantOption, idx: number, listLen: number) => {
    const typed = Number(perVariantAdd[v.id] || 0)
    const checked = selectedIds.has(v.id)
    return (
      <div key={v.id}>
        {idx > 0 && idx < listLen && <div className="h-[1px] bg-[#ececec] w-full" />}
        <div
          onClick={() => selectMode && toggleVarSelect(v.id)}
          className={`flex gap-[12px] items-center py-[14px] w-full ${selectMode ? 'cursor-pointer' : ''}`}
        >
          {selectMode && (
            <span className="pointer-events-none flex"><Checkbox value={checked} /></span>
          )}
          <div className="flex flex-1 flex-col gap-[6px] min-w-0">
            <div className="flex flex-wrap gap-[6px] items-start">
              {v.attrs.map(a => (
                <div key={a} className="bg-[#f2f2f6] px-[8px] py-[4px] rounded-[8px]">
                  <p className="font-medium leading-[1.2] text-[#424242] text-[12px] whitespace-nowrap">{a}</p>
                </div>
              ))}
            </div>
            <p className="font-normal leading-[1.2] text-[#8a8989] text-[12px]">
              {!selectMode && typed > 0 ? (
                <>
                  <span>In stock {v.stock} → </span>
                  <span className="font-semibold text-[#01ae0f]">{v.stock + typed} {unitDisplay}</span>
                </>
              ) : (
                `In stock ${v.stock} ${unitDisplay}`
              )}
            </p>
          </div>
          {!selectMode && (
            <>
              <label className={`bg-white border flex gap-[6px] h-[40px] items-center px-[12px] rounded-[12px] w-[104px] focus-within:border-[#261f8e] ${
                typed > 0 ? 'border-[#261f8e]' : 'border-[#e4e4e4]'
              }`}>
                <input
                  value={perVariantAdd[v.id] ?? ''}
                  onChange={e => setPerVariantAdd(prev => ({ ...prev, [v.id]: e.target.value.replace(/[^0-9]/g, '') }))}
                  placeholder="0"
                  className="flex-1 min-w-0 bg-transparent outline-none text-[#2b2b2b] placeholder:text-[#8c8c8c] text-[16px]"
                />
                <span className="text-[#8a8989] text-[13px]">{unitDisplay}</span>
              </label>
              <button
                type="button"
                onClick={() => { close(); onSwitchBatchWise?.() }}
                className="bg-[#f2f2f6] hover:bg-[#e5e5ef] flex items-center justify-center rounded-[16px] shrink-0 size-[32px]"
                title="View batches"
              >
                <img alt="" className="size-[18px]" src="/figma/prod-arrow-right-round.svg" />
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <StagePortal>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div role="dialog" aria-modal="true" aria-label="Add new stock" className={`relative bg-white flex flex-col gap-[24px] overflow-hidden p-[28px] rounded-[28px] max-h-[calc(100%-40px)] ${
            variants ? 'w-[840px]' : 'w-[720px]'
          } ${closing ? 'pop-out' : 'pop-in'}`}>
            <div className="flex gap-[12px] items-center w-full shrink-0">
              <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[1.1]">
                <p className="font-medium text-[20px] text-black tracking-[-0.4px]">Add new stock</p>
                <p className="font-normal text-[#757575] text-[12px] tracking-[-0.24px]">
                  {variants
                    ? `${p.name} · ${variants.length} variants`
                    : `${p.name} · In stock ${currentStock} ${unitDisplay}`}
                </p>
              </div>
              <CloseButton onClick={close} />
            </div>

            {!variants ? (
              <div className="flex flex-col gap-[16px] w-full">
                <p className="font-normal leading-[1.2] text-[#8a8989] text-[12px]">
                  Enter the stock that just came in — it’s added to what you have.
                </p>
                <div className="bg-white border border-[#e4e4e4] flex items-center justify-between p-[16px] rounded-[20px] w-full">
                  <div className="flex flex-col gap-[4px]">
                    <p className="text-[#8a8989] text-[11px]">In stock now</p>
                    <div className="flex gap-[3px] items-baseline">
                      <p className="font-semibold text-[18px] text-black">{currentStock}</p>
                      <p className="whitespace-nowrap text-[#8a8989] text-[12px]">{unitDisplay}</p>
                    </div>
                  </div>
                  <p className="text-[#8a8989] text-[16px]">+</p>
                  <div className="flex flex-col gap-[4px]">
                    <p className="text-[#8a8989] text-[11px]">New stock</p>
                    <div className="flex gap-[3px] items-baseline">
                      <p className="font-semibold text-[18px] text-[#261f8e]">{addedSingle}</p>
                      <p className="whitespace-nowrap text-[#8a8989] text-[12px]">{unitDisplay}</p>
                    </div>
                  </div>
                  <p className="text-[#8a8989] text-[16px]">=</p>
                  <div className="flex flex-col gap-[4px]">
                    <p className="text-[#8a8989] text-[11px]">After update</p>
                    <div className="flex gap-[3px] items-baseline">
                      <p className="font-semibold text-[18px] text-[#01ae0f]">{afterStock}</p>
                      <p className="whitespace-nowrap text-[#8a8989] text-[12px]">{unitDisplay}</p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-[8px] items-start w-full">
                  <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                    <p className="font-medium text-[#646464] text-[14px] tracking-[-0.24px]">New Stock</p>
                    <label className="bg-white border-[1.5px] border-[#261f8e] flex gap-[8px] items-center p-[16px] rounded-[20px]">
                      <input
                        autoFocus
                        value={addQty}
                        onChange={e => setAddQty(e.target.value.replace(/[^0-9]/g, ''))}
                        className="flex-1 min-w-0 bg-transparent outline-none text-[#2b2b2b] text-[16px] tracking-[-0.32px]"
                      />
                      <span className="text-[#8a8989] text-[13px]">{unitDisplay}</span>
                    </label>
                  </div>
                  <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                    <p className="font-medium text-[#646464] text-[14px] tracking-[-0.24px]">Purchase Price</p>
                    <label className="bg-white border-2 border-[#c4c4c4] focus-within:border-[#261f8e] flex gap-[8px] items-center p-[16px] rounded-[20px]">
                      <span className="text-[#261f8e] text-[16px]">₹</span>
                      <input
                        value={purchasePrice}
                        onChange={e => setPurchasePrice(e.target.value.replace(/[^0-9.]/g, ''))}
                        placeholder="0"
                        className="flex-1 min-w-0 bg-transparent outline-none text-[#2b2b2b] text-[16px] tracking-[-0.32px]"
                      />
                      <span className="text-[#8a8989] text-[13px]">/{unitDisplay}</span>
                    </label>
                  </div>
                </div>

                <button
                  onClick={() => { close(); onSwitchBatchWise?.() }}
                  className="bg-[#261f8e14] hover:bg-[#261f8e20] self-start flex items-center px-[12px] py-[6px] rounded-[38px]"
                >
                  <p className="font-medium text-[#261f8e] text-[12px] tracking-[-0.36px]">Switch to batch-wise</p>
                  <img alt="" className="size-[16px]" src="/figma/prod-link-arrow.svg" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-[16px] w-full overflow-y-auto no-scrollbar flex-1 min-h-0">
                <p className="font-normal leading-[1.2] text-[#8a8989] text-[12px]">
                  {selectMode
                    ? 'Select variants, then add the same stock to all of them at once.'
                    : 'Type the new stock that came in — it’s added to what each variant has. Click › for batches, or Select to add the same stock to several at once.'}
                </p>

                <div className="flex font-medium gap-[12px] items-center text-[14px] w-full">
                  <p className="flex-1 text-[#424242]">
                    {selectMode ? `${selectedIds.size} of ${variants.length} selected` : `${variants.length} Variants`}
                  </p>
                  {selectMode && selectedIds.size > 0 && (
                    <label className="bg-white border border-[#261f8e] flex gap-[6px] h-[34px] items-center px-[10px] rounded-[10px] w-[124px]">
                      <span className="text-[12px] text-[#757575]">+</span>
                      <input
                        value={bulkAdd}
                        onChange={e => setBulkAdd(e.target.value.replace(/[^0-9]/g, ''))}
                        className="flex-1 min-w-0 bg-transparent outline-none text-[#2b2b2b] text-[14px]"
                      />
                      <span className="text-[#8a8989] text-[12px]">{unitDisplay}</span>
                    </label>
                  )}
                  <button
                    onClick={() => { setSelectMode(m => !m); setSelectedIds(new Set()) }}
                    className="text-[#261f8e] underline shrink-0"
                  >
                    {selectMode ? 'Cancel' : 'Select'}
                  </button>
                </div>

                <div className="flex gap-[32px] items-start w-full">
                  <div className="flex flex-1 flex-col min-w-0">
                    {col1.map((v, idx) => renderVariantRow(v, idx, col1.length))}
                  </div>
                  <div className="flex flex-1 flex-col min-w-0">
                    {col2.map((v, idx) => renderVariantRow(v, idx, col2.length))}
                  </div>
                </div>
              </div>
            )}

            <div className="h-[1px] bg-[#ececec] w-full shrink-0" />

            <div className="flex gap-[12px] items-center justify-between w-full shrink-0">
              <div className="flex gap-[16px] items-center py-[2px]">
                <div className="flex gap-[6px] items-center">
                  <Kbd>Esc</Kbd>
                  <p className="whitespace-nowrap text-[#8a8989] text-[12px]">Cancel</p>
                </div>
                <div className="flex gap-[6px] items-center">
                  <Kbd>Enter</Kbd>
                  <p className="whitespace-nowrap text-[#8a8989] text-[12px]">Next field</p>
                </div>
                <div className="flex gap-[6px] items-center">
                  <Kbd icon="/figma/prod-kbd-enter.svg">Ctrl</Kbd>
                  <p className="whitespace-nowrap text-[#8a8989] text-[12px]">
                    {selectMode && selectedIds.size > 0 ? `Update stock · ${selectedIds.size}` : 'Update stock'}
                  </p>
                </div>
              </div>
              <div className="flex gap-[8px] items-center">
                <Button size="md" variant="secondary" onClick={close}>
                  Cancel
                </Button>
                <Button size="md" onClick={submit}>
                  {selectMode && selectedIds.size > 0 ? `Update stock · ${selectedIds.size}` : 'Update stock'}
                </Button>
              </div>
            </div>
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}

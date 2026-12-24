// Variants of one product of the list: the Variants tab of Add product in a pop-up. Nothing changes until Done.
import { useState } from 'react'
import type { AddProductDraft } from '../addproduct/addProductState'
import VariantsTab from '../addproduct/VariantsTab'
import { PopBtn, VarPopup } from '../addproduct/variants/bits'

export default function VariantsPopup({ draft, onDone, onClose }: { draft: AddProductDraft; onDone: (d: AddProductDraft) => void; onClose: () => void }) {
  const [d, setD] = useState(draft)
  const done = (close: () => void) => { onDone(d); close() }
  return (
    <VarPopup width={960} title={draft.name || 'Variants'} onClose={onClose} submit={{ ctrl: true, run: done }} actions={close => <PopBtn onClick={() => done(close)} keys="Ctrl Enter">Done</PopBtn>}>
      <div className="flex h-[480px] w-full"><VariantsTab draft={d} onChange={patch => setD(x => ({ ...x, ...patch }))} /></div>
    </VarPopup>
  )
}

// Barcodes for many products, PART at a time: print the first 100, then a pop-up offers the next 100, until all are done.
// Opened by "Print barcodes" on ticked products, and after Add from Excel, where it first asks (`justAdded`).
// Stopping half way gives back the products not printed yet, so the page can keep them ticked.
import { useMemo, useState } from 'react'
import SuccessModal from '../../components/ui/SuccessModal'
import PrintLabelsModal, { type PrintSettings } from './PrintLabelsModal'
import type { Product } from './data'

/** products in one print */
const PART = 100

export default function PrintQueue({ ids, justAdded, products, onSaveBarcodes, onDone, onClose }: {
  ids: string[]; justAdded?: boolean; products: Product[]
  onSaveBarcodes: (updated: Product[]) => void
  /** every part was printed: labels and products in all */
  onDone: (labels: number, products: number) => void
  /** closed before that; `left` is empty when nothing was printed */
  onClose: (left: string[]) => void
}) {
  const [step, setStep] = useState<'added' | 'print' | 'next'>(justAdded ? 'added' : 'print')
  const [from, setFrom] = useState(0)
  const [sum, setSum] = useState({ labels: 0, products: 0 })
  /** copies and size chosen for one part stay for the next */
  const [settings, setSettings] = useState<PrintSettings>()
  const part = useMemo(() => { const now = new Set(ids.slice(from, from + PART)); return products.filter(p => now.has(p.id)) }, [ids, from, products])
  const of = ids.length, to = Math.min(from + PART, of)
  const stop = () => onClose(from ? ids.slice(from) : [])

  if (step === 'added') return (
    <SuccessModal title={of === 1 ? '1 product added' : `${of} products added`} onClose={stop}
      subtitle={of > PART ? `Print their barcodes now, ${PART} at a time?` : of === 1 ? 'Print its barcode now?' : 'Print their barcodes now?'}
      primary={{ label: of > PART ? `Print first ${PART}` : 'Print barcodes', onClick: () => setStep('print') }} />
  )
  if (step === 'next') return (
    <SuccessModal title={`${from} of ${of} products printed`} subtitle="Stop now and the rest stay selected, to print later" closeLabel="Stop here" onClose={stop}
      primary={{ label: to - from === 1 ? 'Print last 1' : to === of ? `Print last ${to - from}` : `Print next ${PART}`, onClick: () => setStep('print') }} />
  )
  return (
    <PrintLabelsModal key={from} products={part} range={of > PART ? { from: from + 1, to, of } : undefined} start={settings} onSaveBarcodes={onSaveBarcodes} onClose={stop}
      onPrint={(labels, count, used) => {
        const all = { labels: sum.labels + labels, products: sum.products + count }
        if (to === of) return onDone(all.labels, all.products)
        setSum(all); setSettings(used); setFrom(to); setStep('next')
      }} />
  )
}

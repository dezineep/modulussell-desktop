// Add from Excel: one file → check the list → add up to LIMIT products at once. A longer file carries on with its next 200.
// Nothing reaches the shop before "Add"; closing any earlier leaves it as it was. Loaded only when it is opened.
import { useCallback, useEffect, useRef, useState } from 'react'
import Button from '../../../components/ui/Button'
import ModalShell from '../../../components/ui/ModalShell'
import PopupFooter from '../../../components/ui/PopupFooter'
import { productFromDraft } from '../fromDraft'
import { products } from '../store'
import { stockInBatch } from './edit'
import { dropPhotos, squarePhoto } from './photo'
import { readFile, type FileProblem, type ProductFile } from './readFile'
import { giveCodes, takeBack } from './missingCodes'
import ReviewStep from './ReviewStep'
import SampleFiles from './SampleFiles'
import { toRow, type BulkRow } from './toRow'
import UploadStep, { type Say } from './UploadStep'
import Working from './Working'

const LIMIT = 4000
/** photos made small together: quick, without filling the memory with big camera pictures */
const AT_ONCE = 4
/** ms per product: stands for the server saving them a hundred at a time (POST /products), so the progress can be seen */
const SAVE_MS = 4

type Step = { at: 'upload' } | { at: 'reading' | 'adding'; done: number; of: number } | { at: 'review' }
type Batch = { file: ProductFile; /** products already taken from the file */ from: number }

export default function BulkAddSheet({ onAdded, onClose }: { /** closing, after these were added */ onAdded: (ids: string[]) => void; onClose: () => void }) {
  const [step, setStep] = useState<Step>({ at: 'upload' })
  const [say, setSay] = useState<Say | null>(null)
  const [batch, setBatch] = useState<Batch | null>(null)
  const [rows, setRows] = useState<BulkRow[]>([])
  const [lost, setLost] = useState(0) // pictures the browser can't show
  const [over, setOver] = useState(false)
  const [samples, setSamples] = useState(false)
  /** Generate missing barcodes is on: the codes it gave */
  const [codes, setCodes] = useState<string[] | null>(null)
  const giving = useRef(false)
  giving.current = !!codes
  const added = useRef<string[]>([]), picker = useRef<HTMLInputElement>(null)
  const run = useRef(0) // a newer file, or closing, makes older work stop

  const finish = () => (added.current.length ? onAdded(added.current) : onClose())
  const made = useRef(new Set<string>()) // photos that no product in the shop uses yet
  useEffect(() => () => { run.current = -1; dropPhotos([...made.current]) }, [])

  const { file, from } = batch ?? { from: 0 }
  const more = file ? file.items.length - from : 0 // still to be taken from the file

  /** the next products of the file, with their photos made small */
  const openBatch = useCallback(async ({ file, from }: Batch) => {
    const me = ++run.current, items = file.items.slice(from, from + LIMIT), out = items.map((item, i) => toRow(item, `${from + i}`))
    const photos = items.flatMap((item, i) => (item.photo ? [{ row: out[i], read: item.photo }] : []))
    let bad = 0
    for (let i = 0; i < photos.length; i += AT_ONCE) {
      setStep({ at: 'reading', done: Math.round((items.length * i) / photos.length), of: items.length })
      await Promise.all(photos.slice(i, i + AT_ONCE).map(async ({ row, read }) => {
        const url = await squarePhoto(read)
        if (!url) { bad++; return }
        made.current.add(url)
        row.draft.photos = [url]
      }))
      if (run.current !== me) return
    }
    const coded = giving.current ? giveCodes(out) : null
    if (coded) setCodes(coded.given)
    setLost(bad); setRows(coded?.rows ?? out); setBatch({ file, from }); setStep({ at: 'review' })
  }, [])

  const take = useCallback(async (files: FileList | File[] | null | undefined) => {
    if (!files?.length) return
    if (files.length > 1) { setBatch(null); setSay({ bad: true, title: 'One file at a time', detail: 'Put every product in one Excel or CSV file, photos too' }); return }
    const me = ++run.current
    setSay(null); setSamples(false); setBatch(null); setStep({ at: 'reading', done: 0, of: 0 })
    try {
      const file = await readFile(files[0]), n = file.items.length
      if (run.current !== me) return
      if (n <= LIMIT) return void openBatch({ file, from: 0 })
      setBatch({ file, from: 0 })
      setSay({ title: `${n} products found, ${LIMIT} can be added at a time`, detail: `Add the first ${LIMIT} now, then the other ${n - LIMIT} from this same file` })
    } catch (e) {
      if (run.current !== me) return
      const { title, detail } = e as FileProblem // the only kind readFile throws
      setSay({ bad: true, title, detail })
    }
    setStep({ at: 'upload' })
  }, [openBatch])

  /** All of them reach the shop together at the end, so closing half way adds nothing and every list is drawn once. */
  const add = async (picked: BulkRow[]) => {
    const ready = codes ? giveCodes(picked, rows).rows : picked // one emptied by hand gets a code again
    const me = ++run.current, stamp = Date.now(), start = performance.now(), of = ready.length
    if (of > 5) for (let done = 0; done < of; done = Math.min(of, Math.floor((performance.now() - start) / SAVE_MS))) {
      setStep({ at: 'adding', done, of })
      await new Promise(r => setTimeout(r, 100))
      if (run.current !== me) return
    }
    const fresh = ready.map((r, i) => ({ ...productFromDraft(stockInBatch(r.draft)), id: `p-new-${stamp}-${i}` }))
    products.set(list => [...fresh, ...list])
    added.current = [...added.current, ...fresh.map(p => p.id)]
    const ids = new Set(ready.map(r => r.id)), left = rows.filter(r => !ids.has(r.id))
    ready.forEach(r => made.current.delete(r.draft.photos[0]))
    setRows(left)
    const next = file && from + LIMIT < file.items.length ? { file, from: from + LIMIT } : null
    if (left.length) setStep({ at: 'review' })
    else if (next) void openBatch(next)
    else finish()
  }

  const turnCodes = () => {
    if (codes) { setRows(takeBack(rows, new Set(codes))); setCodes(null); return }
    const { rows: coded, given } = giveCodes(rows)
    setRows(coded); setCodes(given)
  }

  const browse = () => picker.current?.click()
  const main = more > LIMIT && batch ? () => void openBatch(batch) : browse
  const keys = useRef({ step, main, browse, more, samples })
  keys.current = { step, main, browse, more, samples }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { step, main, browse, more, samples } = keys.current
      if (step.at !== 'upload' || samples || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const job = e.key === 'Enter' && !(e.target instanceof HTMLButtonElement) ? main : e.shiftKey && e.code === 'KeyO' && more > LIMIT ? browse : !e.shiftKey && e.code === 'KeyD' && more <= LIMIT ? () => setSamples(true) : null
      if (job) { e.preventDefault(); e.stopPropagation(); job() }
    }
    // a file let go anywhere counts; without this the browser would leave the app to open it
    const drag = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
      const can = keys.current.step.at === 'upload'
      setOver(can && e.type === 'dragover')
      if (can && e.type === 'drop') void take(e.dataTransfer.files)
    }
    const leave = (e: DragEvent) => { if (!e.relatedTarget) setOver(false) }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('dragover', drag); window.addEventListener('drop', drag); window.addEventListener('dragleave', leave)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('dragover', drag); window.removeEventListener('drop', drag); window.removeEventListener('dragleave', leave)
    }
  }, [take])

  const long = !!file && file.items.length > LIMIT
  const notes = [...(file?.unused.length ? [`Not used: ${file.unused.join(', ')}`] : []), ...(lost ? [lost === 1 ? '1 photo can’t be shown' : `${lost} photos can’t be shown`] : [])]
  const head = {
    upload: { title: 'Add from Excel', subtitle: `Up to ${LIMIT} products at a time, from one Excel or CSV file` },
    reading: { title: 'Reading your file', subtitle: file?.name },
    adding: { title: 'Adding your products', subtitle: file?.name },
    review: { title: 'Check your products', subtitle: `${file?.name} · ${long ? `products ${from + 1} to ${Math.min(from + LIMIT, file.items.length)} of ${file.items.length}` : `${file?.items.length} products found`}${added.current.length ? ` · ${added.current.length} added` : ''}${notes.map(n => ` · ${n}`).join('')}` },
  }[step.at]

  return (
    <>
    <ModalShell width={1120} heightClass="h-[800px]" gapClass="gap-[16px]" fits={step.at !== 'upload'} onClose={finish} {...head}
      footer={step.at === 'upload' && <PopupFooter hints={[]} left={more > LIMIT && <p className="self-center text-body-small text-tertiary">One file is enough. The rest of the list stays ready.</p>} actions={more > LIMIT
        ? <><Button variant="secondary" keys="Shift O" onClick={browse}>Choose another file</Button><Button keys="Enter" onClick={main}>{`Start with first ${LIMIT}`}</Button></>
        : <><Button variant="secondary" keys="D" onClick={() => setSamples(true)}>Sample files</Button><Button keys="Enter" onClick={browse}>Choose file</Button></>} />}>
      {step.at === 'upload' && <UploadStep limit={LIMIT} say={say} over={over} onBrowse={browse} />}
      {step.at === 'reading' && <Working title={step.of ? `${step.done} of ${step.of} products ready` : 'Opening the file'} done={step.done} of={step.of} />}
      {step.at === 'adding' && <Working title={`${step.done} of ${step.of} products added`} done={step.done} of={step.of} />}
      {step.at === 'review' && <ReviewStep key={from} rows={rows} setRows={setRows} codes={codes} onCodes={turnCodes} onAdd={add} />}
      <input ref={picker} type="file" accept=".xlsx,.xlsm,.csv,.tsv" hidden onChange={e => { void take([...(e.target.files ?? [])]); e.target.value = '' }} />
    </ModalShell>
    {samples && <SampleFiles onClose={() => setSamples(false)} />}
    </>
  )
}

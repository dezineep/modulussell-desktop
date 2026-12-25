// Ready Excel files to try Add from Excel with, right or with mistakes. The files are made by scripts/samples.py.
// Keys: the number on a button (0 is the tenth), or arrows and Enter.
import { useEffect, useState } from 'react'
import Button from '../../../components/ui/Button'
import DottedLine from '../../../components/ui/DottedLine'
import ModalShell from '../../../components/ui/ModalShell'
import Toast from '../../../components/ui/Toast'
import { download } from '../../../data/download'
import { StagePortal } from '../../../nav'

const SIZES: [count: number, about: string][] = [[50, 'For a quick try'], [200, 'For a small shop'], [1000, 'Some without a barcode'], [3000, 'For a big shop'], [4000, 'The most you can add at a time']]
const KINDS = [{ label: 'All correct', end: '' }, { label: 'With mistakes', end: '-with-mistakes' }]

export default function SampleFiles({ onClose }: { onClose: () => void }) {
  const [got, setGot] = useState<{ detail: string; at: number } | null>(null)
  const save = (row: number, kind: number) => {
    const [count] = SIZES[row], { label, end } = KINDS[kind], file = `${count}-products${end}.xlsx`
    download(`/samples/${file}`, file)
    setGot({ detail: `${count} products · ${label}`, at: Date.now() })
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(/^(?:Digit|Numpad)([0-9])$/.exec(e.code)?.[1] || NaN) - 1
      if (!(n >= -1) || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
      e.preventDefault(); e.stopPropagation()
      const at = (n + 10) % 10 // 0 comes after 9
      save(at >> 1, at % 2)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])
  return (
    <ModalShell width={640} gapClass="gap-[16px]" title="Sample Excel files" subtitle="Download one, then choose that file here" onClose={onClose}>
      {SIZES.map(([count, about], row) => (
        <div key={count} className="contents">
          {row > 0 && <DottedLine />}
          <div className="flex items-center gap-[8px] py-[16px]">
            <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
              <p className="text-body-large font-medium leading-[1.3] text-ink">{`${count} products`}</p>
              <p className="text-body-small-plus leading-[1.3] text-tertiary">{about}</p>
            </div>
            {KINDS.map(({ label }, kind) => (
              <Button key={label} variant="secondary" icon="/figma/13b2d829-d40c-414c-9435-822da72e2926.svg" keys={`${(row * 2 + kind + 1) % 10}`} onClick={() => save(row, kind)}>{label}</Button>
            ))}
          </div>
        </div>
      ))}
      {got && <StagePortal><Toast key={got.at} title="File downloaded" detail={got.detail} onClose={() => setGot(null)} className="z-[80]" /></StagePortal>}
    </ModalShell>
  )
}

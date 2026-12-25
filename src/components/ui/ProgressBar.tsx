/** Thin bar, `part` from 0 to 1. Navy while something is on its way, green for what is filled in. */
export default function ProgressBar({ part, label, tone = 'green' }: { part: number; label: string; tone?: 'navy' | 'green' }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)} className="h-[6px] w-full overflow-clip rounded-[3px] bg-[#e4e4e4]">
      <div className={`h-full origin-left rounded-[3px] transition-transform duration-300 ease-out ${tone === 'navy' ? 'bg-[#261f8e]' : 'bg-[#01ae0f]'}`} style={{ transform: `scaleX(${part})` }} />
    </div>
  )
}

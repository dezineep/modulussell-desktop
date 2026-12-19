// The one radio for the whole app — Figma Radio 3275:38455 (on) / 3275:38471 (off).
// 24×22 pill: off = white with 1px #878787 ring; on = navy ring, white gap, navy dot.
export default function Radio({ on, className = '' }: { on: boolean; className?: string }) {
  return (
    <span aria-hidden className={`flex h-[22px] w-[24px] shrink-0 items-center justify-center rounded-full border p-[2px] transition-colors duration-150 ${on ? 'border-[#261f8e] bg-[#261f8e]' : 'border-[#878787] bg-white'} ${className}`}>
      {on && (
        <span className="check-in flex size-full items-center justify-center rounded-full bg-white">
          <span className="block h-[14px] w-[15px] rounded-full bg-[#261f8e]" />
        </span>
      )}
    </span>
  )
}

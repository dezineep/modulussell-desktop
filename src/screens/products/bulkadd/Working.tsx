// Reading the file or adding the products, with how far it has come. Figma 8j (6035:167195).
import { AddingArt } from './art'

export default function Working({ title, done, of }: { title: string; done: number; /** 0 = not known yet */ of: number }) {
  return (
    <div role="status" className="fade-in flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-[24px] pb-[48px]">
      <AddingArt />
      <div className="flex flex-col items-center gap-[4px] text-center">
        <p className="text-[20px] font-medium leading-[1.3] text-black">{title}</p>
        <p className="text-[14px] leading-[1.3] text-[#737373]">Getting names, prices and photos ready</p>
      </div>
      <div role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={of} aria-valuenow={done} className="h-[8px] w-[320px] max-w-full overflow-hidden rounded-full bg-[rgba(38,31,142,0.1)]">
        <div className="h-full w-full origin-left rounded-full bg-[#261f8e] transition-transform duration-200" style={{ transform: `scaleX(${of ? done / of : 0})` }} />
      </div>
    </div>
  )
}

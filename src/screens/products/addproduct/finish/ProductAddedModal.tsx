import { useEffect, useRef } from 'react'
import { FrameBox, StagePortal } from '../../../../nav'
import Overlay from '../../../../components/ui/Overlay'
import { useExit } from '../../../../components/ui/useExit'
import Button from '../../../../components/ui/Button'
import { DashedLine } from './parts'
import './added.css'

/** illus/product-added (Figma 4195:100177): shadow, halo, badge, drawn tick, 7 confetti — one 2s loop (added.css). */
function AddedIllustration() {
  const rect = (left: number, top: number, w: number, h: number, bw: number, bh: number, color: string, deg: number, x: number, y: number, r: number, delay: number) => (
    <div aria-hidden className="absolute flex items-center justify-center" style={{ left, top, width: w, height: h }}>
      <div style={{ rotate: `${deg}deg` }}>
        <div className="pa-confetti rounded-[2px]" style={{ width: bw, height: bh, background: color, animationDelay: `${delay}ms`, ['--x' as string]: `${x}px`, ['--y' as string]: `${y}px`, ['--r' as string]: `${r}deg` }} />
      </div>
    </div>
  )
  const dot = (src: string, left: number, top: number, size: number, x: number, y: number, r: number, delay: number) => (
    <img alt="" className="pa-confetti absolute block" src={src}
      style={{ left, top, width: size, height: size, animationDelay: `${delay}ms`, ['--x' as string]: `${x}px`, ['--y' as string]: `${y}px`, ['--r' as string]: `${r}deg` }} />
  )
  return (
    <div className="h-[116px] relative shrink-0 w-[160px]">
      <img alt="" className="pa-shadow absolute block h-[6px] left-[50px] top-[106px] w-[60px]" src="/figma/ap-added-shadow.svg" />
      <img alt="" className="pa-halo absolute block left-[30px] size-[100px] top-[2px]" src="/figma/ap-added-halo.svg" />
      <img alt="" className="pa-badge absolute block left-[44px] size-[72px] top-[16px]" src="/figma/ap-added-badge.svg" />
      <svg className="pa-tick absolute left-[61px] top-[38px]" width="38" height="29" viewBox="0 0 38 29" fill="none" aria-hidden>
        <path d="M3 15L14 26L35 3.00002" pathLength={1} stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {rect(22, 20, 8.464, 10.66, 4, 10, '#9996ed', -30, 27, 13, 60, 0)}
      {rect(126.26, 18, 9.012, 10.486, 4, 10, '#f5c454', 35, -25, 14, -60, 40)}
      {dot('/figma/ap-added-c3.svg', 30, 70, 6, 24, -10, 60, 80)}
      {dot('/figma/ap-added-c4.svg', 128, 50, 5, -25, 0, -60, 120)}
      {rect(76, -0.69, 5.502, 9.558, 4, 9, '#1fa363', -10, 1, 24, 60, 160)}
      {dot('/figma/ap-added-c6.svg', 16, 46, 4, 31, 2, -60, 200)}
      {dot('/figma/ap-added-c7.svg', 112, 4, 5, -17, 23, 60, 240)}
    </div>
  )
}

export default function ProductAddedModal({
  productName,
  onShare,
  onPrintBarcode,
  onAddAnother,
  onViewProduct,
  onClose,
}: {
  productName: string
  onShare: () => void
  onPrintBarcode: () => void
  onAddAnother: () => void
  onViewProduct: () => void
  onClose: () => void
}) {
  // Every exit plays pop-out first, then runs the chosen action (or onClose for Esc / overlay).
  const pending = useRef<(() => void) | null>(null)
  const [closing, close] = useExit(() => (pending.current ?? onClose)())
  const exitThen = (fn: () => void) => { pending.current = fn; close() }
  const closeRef = useRef(close)
  closeRef.current = close

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  return (
    <StagePortal>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div className={`relative bg-white flex flex-col gap-[16px] items-start pb-[24px] pt-[32px] px-[24px] rounded-[24px] w-[440px] ${closing ? 'pop-out' : 'pop-in'}`}>
            <div className="flex flex-col gap-[8px] items-center w-full">
              <AddedIllustration />
              <p className="font-medium leading-[1.2] text-[20px] text-black whitespace-nowrap">Product added</p>
              <p className="font-normal leading-[1.2] text-[#8a8989] text-[13px] text-center">{productName} is ready to sell</p>
            </div>

            <div className="bg-white border border-[#e4e4e4] flex flex-col px-[16px] py-[4px] rounded-[16px] w-full">
              <div className="flex gap-[16px] items-center py-[8px] w-full">
                <img alt="" className="block size-[24px] shrink-0" src="/figma/ap-added-buy.svg" />
                <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[normal]">
                  <p className="font-medium text-[16px] text-black">Live on your BUY store</p>
                  <p className="font-normal text-[#8a8989] text-[12px]">Customers can order it online now</p>
                </div>
                <button onClick={onShare}
                  className="press bg-white border border-[#e4e4e4] hover:border-[#261f8e] transition-colors px-[16px] py-[4px] rounded-[54px] shrink-0 font-medium leading-[normal] text-[#261f8e] text-[13px]">
                  Share
                </button>
              </div>
              <DashedLine />
              <button onClick={() => exitThen(onPrintBarcode)}
                className="group flex gap-[16px] items-center py-[8px] w-full text-left">
                <img alt="" className="block size-[24px] shrink-0" src="/figma/ap-added-barcode.svg" />
                <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[normal]">
                  <p className="font-medium text-[16px] text-black">Print barcode label</p>
                  <p className="font-normal text-[#8a8989] text-[12px]">For the shelf or the packet</p>
                </div>
                <img alt="" className="block size-[20px] shrink-0 transition-transform group-hover:translate-x-[2px]" src="/figma/prod-arrow-right-round.svg" />
              </button>
            </div>

            <div className="flex flex-col gap-[8px] w-full">
              <Button className="w-full" onClick={() => exitThen(onAddAnother)}>Add another product</Button>
              <Button className="w-full" variant="secondary" onClick={() => exitThen(onViewProduct)}>View product</Button>
            </div>
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}

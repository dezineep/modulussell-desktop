import { useEffect, useRef } from 'react'
import { FrameBox, StagePortal } from '../../nav'
import Overlay from '../../components/ui/Overlay'
import CloseButton from '../../components/ui/CloseButton'
import { useExit } from '../../components/ui/useExit'
import type { Product } from './data'

type Props = {
  products: Product[]
  onConfirm: () => void
  onFixProduct: (p: Product) => void
  onClose: () => void
}

function getIssues(p: Product) {
  const issues: string[] = []
  if (!p.img) issues.push('No photo')
  if (!p.categoryLeaf) issues.push('No category')
  if (p.stock == null || p.stock <= 0) issues.push('No stock')
  return issues
}

export default function FeatureAllModal({ products, onConfirm, onFixProduct, onClose }: Props) {
  const [closing, close] = useExit(onClose)
  const closeRef = useRef(close)
  closeRef.current = close

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  const withIssues = products.map(p => ({ p, issues: getIssues(p) })).filter(x => x.issues.length > 0)
  const readyCount = products.length - withIssues.length

  const multiFix = withIssues.filter(x => x.issues.length > 1)
  const singleFixGroups = [
    { label: 'Need photo', list: withIssues.filter(x => x.issues.length === 1 && x.issues[0] === 'No photo') },
    { label: 'Need category', list: withIssues.filter(x => x.issues.length === 1 && x.issues[0] === 'No category') },
    { label: 'Need stock', list: withIssues.filter(x => x.issues.length === 1 && x.issues[0] === 'No stock') },
  ].filter(g => g.list.length > 0)

  const groups = [
    ...(multiFix.length > 0 ? [{ label: 'Need more than one fix', list: multiFix }] : []),
    ...singleFixGroups,
  ]

  return (
    <StagePortal>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div className={`relative bg-white flex flex-col gap-[16px] items-center overflow-hidden p-[24px] rounded-[24px] w-[500px] max-h-[calc(100%-40px)] ${closing ? 'pop-out' : 'pop-in'}`}>
            <div className="flex gap-[12px] items-start w-full shrink-0">
              <div className="flex flex-1 flex-col gap-[6px] min-w-0">
                <p className="font-medium leading-[1.1] text-[20px] text-black tracking-[-0.4px]">
                  Feature all products on BUY?
                </p>
                <p className="font-normal leading-[1.2] text-[#757575] text-[12px] tracking-[-0.24px]">
                  {readyCount} of {products.length} products are ready to list
                </p>
              </div>
              <CloseButton onClick={close} />
            </div>

            <div className="flex flex-col gap-[12px] items-start w-full overflow-y-auto no-scrollbar flex-1 min-h-0">
              <div className="bg-[#f2f2f6] flex items-start px-[12px] py-[10px] rounded-[12px] w-full shrink-0">
                <p className="font-normal leading-normal text-[#646464] text-[12px]">
                  Products need a photo, stock and a category to show on BUY. They join automatically once fixed.
                </p>
              </div>

              {groups.map((g, gi) => (
                <div key={g.label} className={`flex flex-col w-full ${gi > 0 ? 'pt-[4px]' : ''}`}>
                  <p className="font-medium text-[#2b2b2b] text-[12px] pb-[4px]">
                    {g.label} ({g.list.length})
                  </p>
                  {g.list.map(({ p, issues }) => (
                    <button
                      key={p.id}
                      onClick={() => { close(); onFixProduct(p) }}
                      className="flex gap-[12px] items-center py-[10px] w-full hover:bg-[#fafafa] rounded-[12px] px-[4px] -mx-[4px] transition-colors text-left"
                    >
                      {p.img ? (
                        <img alt="" className="rounded-[12px] shrink-0 size-[48px] object-cover" src={p.img} />
                      ) : (
                        <div className="bg-[#eeedf8] rounded-[12px] shrink-0 size-[48px]" />
                      )}
                      <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                        <p className="font-medium text-[#2b2b2b] text-[14px] truncate">{p.name}</p>
                        <p className="font-normal text-[#757575] text-[12px] truncate">
                          <span>{p.price}</span>
                          <span className="text-[#e20013]">  ·  {issues.join('  ·  ')}</span>
                        </p>
                      </div>
                      <img alt="" className="size-[20px] shrink-0" src="/figma/prod-arrow-right-round.svg" />
                    </button>
                  ))}
                </div>
              ))}
            </div>

            <button
              onClick={() => { onConfirm(); close() }}
              className="press bg-[#261f8e] flex gap-[8px] items-center justify-center px-[20px] py-[12px] rounded-[30px] w-full shrink-0"
            >
              <span className="font-medium leading-[1.2] text-[14px] text-white tracking-[-0.42px]">
                Feature {readyCount} products on BUY
              </span>
            </button>
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}

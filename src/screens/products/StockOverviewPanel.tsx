// 07r Stock overview pop-up (Figma 5426:128120): centred 560 modal at x440 y215, dotted row dividers.
import { useEffect, useRef } from 'react'
import UiCloseButton from '../../components/ui/CloseButton'
import { FrameBox, StagePortal } from '../../nav'
import Overlay from '../../components/ui/Overlay'
import { useExit } from '../../components/ui/useExit'
import type { StockHealth } from './data'

export const HEALTH_NAME: Record<StockHealth, string> = { healthy: 'Healthy stock', low: 'Running low', out: 'Out of stock' }

type Props = {
  onClose: () => void
  onSelectHealth: (h: StockHealth) => void
  onAddMissingPrice: () => void
  stats: {
    stockValueLabel: string
    totalProducts: number
    availableToSell: number
    missingCostCount: number
    healthy: number
    low: number
    out: number
  }
}

export default function StockOverviewPanel({ onClose, onSelectHealth, onAddMissingPrice, stats }: Props) {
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

  const pct = (n: number) => `${Math.round((n / Math.max(stats.totalProducts, 1)) * 100)}%`
  const rows: { id: StockHealth; label: string; sub: string; count: number; color: string }[] = [
    { id: 'healthy', label: HEALTH_NAME.healthy, sub: 'Above the alert level', count: stats.healthy, color: 'var(--color-success-670)' },
    { id: 'low', label: HEALTH_NAME.low, sub: 'At or below the alert level', count: stats.low, color: 'var(--color-warning-620)' },
    { id: 'out', label: HEALTH_NAME.out, sub: 'Nothing left to sell', count: stats.out, color: 'var(--color-danger-560)' },
  ]

  return (
    <StagePortal>
      <div className="absolute inset-0">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox>
          <div
            className={`absolute left-[440px] top-[215px] w-[560px] bg-surface flex flex-col gap-[16px] overflow-clip p-[24px] rounded-[28px] ${closing ? 'pop-out' : 'pop-in'}`}
          >
            <div className="flex gap-[8px] items-start w-full shrink-0">
              <div className="flex flex-1 flex-col gap-[4px] leading-normal min-w-0">
                <p className="font-semibold text-primary text-heading-h2">Stock overview</p>
                <p className="font-normal text-tertiary text-body-small-plus">How your stock is doing right now</p>
              </div>
              <UiCloseButton onClick={close} />
            </div>

            <div className="border border-default flex flex-col gap-[8px] p-[16px] rounded-[16px] w-full shrink-0">
              <p className="font-normal text-tertiary text-body-small-plus leading-normal">Stock value</p>
              <p className="font-semibold text-primary text-display-small leading-normal">{stats.stockValueLabel}</p>
              <div className="flex gap-[24px] items-start leading-normal">
                <div className="flex flex-col gap-[4px]">
                  <p className="font-semibold text-primary text-body-large">{stats.totalProducts}</p>
                  <p className="font-normal text-tertiary text-body-small">Products</p>
                </div>
                <div className="flex flex-col gap-[4px]">
                  <p className="font-semibold text-primary text-body-large">{stats.availableToSell}</p>
                  <p className="font-normal text-tertiary text-body-small">Available to sell</p>
                </div>
              </div>
              <p className="font-normal text-tertiary text-body-small leading-normal">Counted at purchase price.</p>
              {stats.missingCostCount > 0 && (
                <div className="bg-warning-60 flex gap-[8px] items-center p-[8px] rounded-[12px] w-full">
                  <img alt="" className="size-[16px] shrink-0" src="/icons/info-circle.svg" />
                  <p className="flex-1 font-normal text-primary text-body-small leading-normal">
                    {stats.missingCostCount} {stats.missingCostCount === 1 ? 'product has' : 'products have'} no purchase price, so they aren&apos;t counted.
                  </p>
                  <button
                    onClick={() => { close(); onAddMissingPrice() }}
                    className="font-medium text-brand text-body-small shrink-0 hover:underline whitespace-nowrap"
                  >
                    Add price
                  </button>
                </div>
              )}
            </div>

            <div className="border border-default flex flex-col gap-[8px] p-[16px] rounded-[16px] w-full shrink-0">
              <p className="font-medium text-primary text-body-large leading-normal">Stock health</p>
              <div className="flex gap-[4px] items-start w-full">
                {rows.map(r => (
                  <div
                    key={r.id}
                    style={{ flexGrow: Math.max(r.count, 1), backgroundColor: r.color }}
                    className="h-[8px] rounded-[99px] min-w-[6px]"
                  />
                ))}
              </div>
              <div className="flex flex-col w-full">
                {rows.map((r, i) => (
                  <div key={r.id}>
                    {i > 0 && <div className="my-[8px] h-px w-full bg-[repeating-linear-gradient(90deg,#e4e4e4_0_8px,transparent_8px_16px)]" />}
                    <button
                      onClick={() => { onSelectHealth(r.id); close() }}
                      className="press flex gap-[8px] items-center py-[4px] w-full hover:bg-neutral-25 rounded-[8px] transition-colors text-left"
                    >
                      <span className="size-[10px] rounded-full shrink-0" style={{ backgroundColor: r.color }} />
                      <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-normal">
                        <p className="font-medium text-primary text-body-medium">{r.label}</p>
                        <p className="font-normal text-tertiary text-body-small">{r.sub}</p>
                      </div>
                      <div className="flex flex-col gap-[4px] items-end leading-normal shrink-0">
                        <p className="font-semibold text-primary text-body-large">{r.count}</p>
                        <p className="font-normal text-tertiary text-body-small">{pct(r.count)}</p>
                      </div>
                      <img alt="" className="size-[18px] shrink-0" src="/icons/arrow-right.svg" />
                    </button>
                  </div>
                ))}
              </div>
              <p className="font-normal text-tertiary text-body-small leading-normal">
                Click a row to see those products in the list.
              </p>
            </div>
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}

// 7 'Product added' PG/Toast (Figma 3568:65597) — bottom-left of the Stage (x=290, 24px above the bottom). Render inside <Stage>.
import Toast from '../../../../components/ui/Toast'

export default function ProductAddedToast({ onClose, name, onBuy = true }: { onClose: () => void; name: string; onBuy?: boolean }) {
  return (
    <Toast title="Product added" detail={onBuy ? `${name} is now live on your BUY store` : `${name} is ready to sell`} onClose={onClose}
      className="absolute bottom-[24px] left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] z-[60]" />
  )
}

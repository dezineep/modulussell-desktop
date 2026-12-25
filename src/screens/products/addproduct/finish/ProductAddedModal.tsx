// Product added (Figma 4195:100177): the shared SuccessModal plus the "Live on your BUY store" card.
import SuccessModal from '../../../../components/ui/SuccessModal'

export default function ProductAddedModal({ productName, live, onShare, onPrintBarcode, onCreatePo, onFirstBill, onClose }: {
  productName: string
  /** featured on BUY: shows the "Live on your BUY store" card */
  live: boolean
  onShare: () => void
  onPrintBarcode: () => void
  onCreatePo: () => void
  /** a shop without any bills: its first bill comes before a purchase order */
  onFirstBill?: () => void
  onClose: () => void
}) {
  return (
    <SuccessModal title="Product added" subtitle={`${productName} is ready to sell`} onClose={onClose}
      primary={onFirstBill ? { label: 'Make your first bill', onClick: onFirstBill } : { label: 'Create purchase order', onClick: onCreatePo }}
      secondary={[{ label: 'Print barcode', k: 'P', onClick: onPrintBarcode }]}>
      {live && (
        <div className="bg-surface border border-default flex gap-[16px] items-center px-[16px] py-[8px] rounded-[16px] w-full">
          <img alt="" className="block size-[24px] shrink-0" src="/figma/ap-added-buy.svg" />
          <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[normal]">
            <p className="font-medium text-body-large text-ink">Live on your BUY store</p>
            <p className="font-normal text-muted text-body-small">Customers can order it online now</p>
          </div>
          <button onClick={onShare}
            className="press bg-surface border border-strong hover:border-brand transition-colors px-[16px] py-[4px] rounded-[54px] shrink-0 font-medium leading-[normal] text-brand text-body-small-plus">
            Share
          </button>
        </div>
      )}
    </SuccessModal>
  )
}

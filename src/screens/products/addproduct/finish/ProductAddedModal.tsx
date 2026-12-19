// Product added (Figma 4195:100177): the shared SuccessModal plus the "Live on your BUY store" card.
import SuccessModal from '../../../../components/ui/SuccessModal'

export default function ProductAddedModal({ productName, live, onShare, onPrintBarcode, onCreatePo, onClose }: {
  productName: string
  /** featured on BUY: shows the "Live on your BUY store" card */
  live: boolean
  onShare: () => void
  onPrintBarcode: () => void
  onCreatePo: () => void
  onClose: () => void
}) {
  return (
    <SuccessModal title="Product added" subtitle={`${productName} is ready to sell`} onClose={onClose}
      primary={{ label: 'Create purchase order', onClick: onCreatePo }}
      secondary={[{ label: 'Print barcode', k: 'P', onClick: onPrintBarcode }]}>
      {live && (
        <div className="bg-white border border-[#e4e4e4] flex gap-[16px] items-center px-[16px] py-[8px] rounded-[16px] w-full">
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
      )}
    </SuccessModal>
  )
}

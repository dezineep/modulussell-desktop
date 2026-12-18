export default function EmptyProductsState({
  title = 'Add your first product',
  subtitle = 'Add what you sell once — then bill it in one tap, track stock and sell it on BUY. Scan the barcode or just type a name and price.',
  ctaLabel = 'Add first product',
  onAction,
}: {
  title?: string
  subtitle?: string
  ctaLabel?: string
  onAction: () => void
}) {
  return (
    <div className="flex flex-col gap-[10px] items-center pt-[56px] pb-[32px] px-[16px] w-full animate-[fadeIn_220ms_ease-out]">
      <div className="h-[180px] relative shrink-0 w-[260px]">
        <img alt="" className="absolute left-[12px] top-[166px] w-[236px] h-[2px]" src="/figma/prod-empty-ground.svg" />
        <div className="absolute h-[140px] left-[14px] top-[26px] w-[110px] ill-float-slow">
          <div className="absolute inset-[31.79%_17.73%_2.86%_7.27%]">
            <img alt="" className="block size-full" src="/figma/prod-empty-box.svg" />
          </div>
        </div>
        <div className="absolute h-[30px] left-[111px] top-[86px] w-[50px]">
          <img alt="" className="absolute h-[18.056px] left-0 top-[7.94px] w-[44px]" src="/figma/prod-empty-path.svg" />
          <img alt="" className="absolute h-[10px] left-[39px] top-[3px] w-[6px] ill-nudge-x" src="/figma/prod-empty-arrow.svg" />
        </div>
        <div className="absolute h-[140px] left-[160px] top-[24px] w-[80px] ill-float" style={{ animationDelay: '300ms' }}>
          <img alt="" className="absolute h-[136px] left-[2px] top-[2px] w-[76px]" src="/figma/prod-empty-phone.svg" />
          <img alt="" className="absolute h-[108px] left-[10px] top-[16px] w-[60px]" src="/figma/prod-empty-screen.svg" />
          <img alt="" className="absolute h-[2px] left-[30px] top-[9px] w-[20px]" src="/figma/prod-empty-speaker.svg" />
          <div className="absolute h-[108px] left-[10px] top-[16px] w-[60px]">
            <img alt="" className="absolute h-[26px] left-[15px] top-[8px] w-[30px] ill-card-pulse" src="/figma/prod-empty-img.svg" />
            <img alt="" className="absolute h-[2px] left-[13px] top-[46px] w-[34px] ill-card-pulse" style={{ animationDelay: '150ms' }} src="/figma/prod-empty-name.svg" />
            <img alt="" className="absolute h-[3px] left-[18px] top-[56px] w-[24px] ill-card-pulse" style={{ animationDelay: '300ms' }} src="/figma/prod-empty-price.svg" />
            <img alt="" className="absolute h-[18px] left-[10px] top-[74px] w-[40px] ill-card-pulse" style={{ animationDelay: '450ms' }} src="/figma/prod-empty-save.svg" />
          </div>
        </div>
        <img alt="" className="absolute left-[236px] size-[14px] top-[14px] ill-twinkle" src="/figma/prod-empty-sparkle.svg" />
        <img alt="" className="absolute left-[146px] size-[6px] top-[40px] ill-twinkle" style={{ animationDelay: '250ms' }} src="/figma/prod-empty-gold-dot.svg" />
        <img alt="" className="absolute left-[6px] size-[7px] top-[64px] ill-twinkle" style={{ animationDelay: '500ms' }} src="/figma/prod-empty-dot.svg" />
        <img alt="" className="absolute left-[134px] size-[5px] top-[150px] ill-twinkle" style={{ animationDelay: '750ms' }} src="/figma/prod-empty-dot2.svg" />
      </div>

      <p className="font-medium text-[18px] text-black text-center">{title}</p>
      <p className="font-normal leading-[17px] text-[#707070] text-[12px] text-center w-[300px]">{subtitle}</p>
      <div className="h-[6px]" />
      <button
        onClick={onAction}
        className="press bg-[#261f8e] flex gap-[8px] items-center justify-center px-[24px] py-[12px] rounded-[30px]"
      >
        <img alt="" className="size-[20px]" src="/figma/prod-empty-cta-add.svg" />
        <span className="font-medium leading-[1.2] text-[16px] text-white tracking-[-0.48px]">
          {ctaLabel}
        </span>
      </button>
    </div>
  )
}

// The SELL wordmark (brackets + letters, two layers from Figma). Default 72×35; pass a height to scale it.
export default function SellLogo({ height = 35 }: { height?: number }) {
  return (
    <span className="relative block shrink-0" style={{ height, width: (height * 72) / 35 }}>
      <img alt="SELL" className="absolute inset-0 block size-full max-w-none" src="/figma/264bee1b-d45f-438a-873f-98114b38ba1d.svg" />
      <img alt="" className="absolute left-[14.76%] top-[26.64%] h-[46.17%] w-[71.28%] block max-w-none" src="/figma/1402f407-c5b4-46e8-92f1-e42ce6f82d08.svg" />
    </span>
  )
}

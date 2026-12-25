/** White frame and thirds over a photo being cropped. */
export default function CropGrid() {
  return (
    <>
      <div className="pointer-events-none absolute inset-0 rounded-[16px] border-2 border-surface shadow-[inset_0_0_0_1px_--alpha(var(--color-black)/15%)]" />
      <div className="pointer-events-none absolute inset-y-0 left-1/3 right-1/3 border-x border-white/60" />
      <div className="pointer-events-none absolute inset-x-0 top-1/3 bottom-1/3 border-y border-white/60" />
    </>
  )
}

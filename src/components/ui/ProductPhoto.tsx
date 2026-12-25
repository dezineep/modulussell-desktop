// A product's photo, everywhere products are shown. No photo, or one that fails to load, shows the package icon, never an empty box.
import { useState } from 'react'

export default function ProductPhoto({ src, className = '', lazy }: { src?: string | null; /** its size and corners */ className?: string; lazy?: boolean }) {
  const [broken, setBroken] = useState<string | null>(null)
  return src && src !== broken
    ? <img alt="" src={src} loading={lazy ? 'lazy' : undefined} onError={() => setBroken(src)} className={`block shrink-0 object-cover ${className}`} />
    : <span className={`flex shrink-0 items-center justify-center bg-primary-90 ${className}`}><img alt="" src="/icons/package.svg" className="size-[24px]" /></span>
}

// A QR code drawn as one crisp shape, with the blank border phones need around it.
import { useMemo } from 'react'
import qrcode from 'qrcode-generator'

export default function Qr({ data, size, label }: { data: string; size: number; label: string }) {
  const { n, path } = useMemo(() => {
    const qr = qrcode(0, 'M') // 0 = smallest size that fits
    qr.addData(data)
    qr.make()
    const n = qr.getModuleCount()
    let path = ''
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`
    return { n, path }
  }, [data])
  return (
    // blank squares around the code, so phones can find it (the white page adds the rest)
    <svg role="img" aria-label={label} data-qr={data} width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`} shapeRendering="crispEdges" className="block bg-white">
      <path d={path} fill="#111" />
    </svg>
  )
}

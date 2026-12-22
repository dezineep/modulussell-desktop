// Working UPI payment QR: any UPI app opens with the shop's UPI ID, its name and the exact amount filled in.
import { useMemo } from 'react'
import qrcode from 'qrcode-generator'
import { useActiveStore } from '../StoreSwitcherModal'
import { useSettingsState } from '../../screens/settings/settingsState'

/** NPCI deep link behind every UPI QR. No amount yet = the customer types it. */
export function upiLink(upiId: string, name: string, amount: number) {
  const q = [`pa=${encodeURIComponent(upiId).replace('%40', '@')}`, `pn=${encodeURIComponent(name)}`]
  if (amount > 0) q.push(`am=${amount.toFixed(2)}`)
  return `upi://pay?${[...q, 'cu=INR'].join('&')}`
}

export default function UpiQr({ upiId, amount, size }: { upiId: string; amount: number; size: number }) {
  const { storeDetails } = useSettingsState()
  const store = useActiveStore()
  const link = upiLink(upiId, storeDetails.businessName || store.name, amount)
  const { n, path } = useMemo(() => {
    const qr = qrcode(0, 'M') // 0 = smallest size that fits
    qr.addData(link)
    qr.make()
    const n = qr.getModuleCount()
    let path = ''
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`
    return { n, path }
  }, [link])
  return (
    // blank squares around the code, so phones can find it (the white page adds the rest)
    <svg role="img" aria-label="UPI QR" data-upi={link} width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`} shapeRendering="crispEdges" className="block bg-white">
      <path d={path} fill="#111" />
    </svg>
  )
}

// Working UPI payment QR: any UPI app opens with the shop's UPI ID, its name and the exact amount filled in.
import Qr from './Qr'
import { useActiveStore } from '../../data/activeStore'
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
  return <Qr data={upiLink(upiId, storeDetails.businessName || store.name, amount)} size={size} label="UPI QR" />
}

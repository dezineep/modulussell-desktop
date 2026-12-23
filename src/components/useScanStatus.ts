// What can scan right now: the phone app, and a USB / Bluetooth scanner once it has scanned something
// (a browser can't see a scanner before that). Scan item and Add barcode both read it.
import { useScannerSeen } from './barcodeScanner'
import { usePhoneStatus } from './PhoneLink'

export default function useScanStatus() {
  const phone = usePhoneStatus(), scanner = useScannerSeen()
  return { phone, scanner, ready: phone === 'on' || scanner }
}

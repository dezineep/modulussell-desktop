// Connect phone: the "Modulus Scan Desktop" Android app joins over the internet (scan the QR once) or Bluetooth (pick the
// paired phone once); an iPhone opens the scanner page (screens/scan) from its own QR. Either way this browser remembers the phone.
import { useEffect, useState } from 'react'
import Button from './ui/Button'
import ModalShell from './ui/ModalShell'
import Qr from './ui/Qr'
import Steps from './ui/Steps'
import TabSwitcher from './ui/TabSwitcher'
import { bluetoothWorks, chooseBluetooth, forgetBluetooth, usePhoneBluetooth } from './phoneBluetooth'
import { endOffer, offerLink, unlinkPhone, usePhoneLink } from './phoneScanner'
import { canLock } from './phoneSecret'

const WAYS = ['Android', 'iPhone', 'Bluetooth'] as const
type Way = (typeof WAYS)[number]
const HINT: Record<Way, string> = {
  Android: 'Over Wi-Fi or mobile data · most reliable', iPhone: 'iPhone 12 or newer · no app needed · over Wi-Fi or mobile data', Bluetooth: 'For an Android phone with no internet',
}

const Status = ({ ok, children }: { ok: boolean; children: string }) => (
  <p role="status" className={`w-full text-body-small font-medium leading-[1.2] ${ok ? 'text-success-560' : 'text-warning-710'}`}>{children}</p>
)
const Note = ({ children }: { children: React.ReactNode }) => <p className="w-full text-body-medium leading-[1.4] text-secondary">{children}</p>
const Joined = ({ phone }: { phone: string }) => (
  <Note>Scans from <span className="font-medium text-default">{phone}</span> go straight into Sell. For photos, tap Photo on the phone. Keep Sell open; the phone connects again by itself next time.</Note>
)

function Internet({ iphone }: { iphone: boolean }) {
  const { phone, online, qr, page } = usePhoneLink(), data = iphone ? page : qr
  useEffect(() => { offerLink(); return endOffer }, [phone])
  if (!canLock) return <Note>Open Sell from its https address to connect a phone.</Note>
  return (
    <>
      {phone ? <Joined phone={phone} /> : (
        <>
          <div className="self-center rounded-[20px] border border-default p-[8px]">{data && <Qr data={data} size={224} label="Connect phone QR" />}</div>
          <Steps steps={iphone ? ['Open the Camera on your iPhone', 'Point it at this code and tap the link'] : ['Open Modulus Scan Desktop on your phone', 'Point its camera at this code']} />
        </>
      )}
      <Status ok={online}>{!online ? 'Connecting to the internet…' : phone ? 'Ready for scans' : 'Waiting for your phone…'}</Status>
    </>
  )
}

function Bluetooth() {
  const { phone, state } = usePhoneBluetooth()
  if (!bluetoothWorks) return <Note>Bluetooth needs Google Chrome or Microsoft Edge on a computer. Open Sell there, or use the Android tab.</Note>
  return (
    <>
      {phone ? <Joined phone={phone} /> : (
        <Steps steps={['On your phone, open Modulus Scan Desktop, tap Connect to computer and choose Bluetooth',
          'First time only: tap Make phone visible, then on this computer open Settings › Bluetooth & devices › Add device and choose your phone',
          'Press Choose phone below and pick your phone in the list']} />
      )}
      {(phone || state !== 'off') && (
        <Status ok={state === 'on'}>{state === 'on' ? 'Ready for scans' : state === 'connecting' ? 'Connecting…'
          : state === 'failed' ? 'Could not connect. Open the app on your phone, choose Bluetooth, then try again.' : 'Looking for your phone. Open the app on it.'}</Status>
      )}
    </>
  )
}

export default function PhoneLinkModal({ onClose }: { onClose: () => void }) {
  const net = usePhoneLink(), bt = usePhoneBluetooth()
  const [way, setWay] = useState<Way>(bt.phone && !net.phone ? 'Bluetooth' : /iPhone|iPad/.test(net.phone) ? 'iPhone' : 'Android')
  const blue = way === 'Bluetooth'
  const phone = blue ? bt.phone : net.phone
  const ready = blue ? bt.state === 'on' : !!net.phone
  return (
    <ModalShell title={ready ? 'Phone connected' : 'Connect phone'} subtitle="Scan barcodes and send photos with your phone" width={480} heightClass="h-[560px]" zClass="z-[60]" onClose={onClose}
      footer={(phone || (blue && bluetoothWorks)) && (
        <div className="flex w-full gap-[8px]">
          {phone && <Button variant="stop" fill onClick={blue ? forgetBluetooth : unlinkPhone}>Disconnect phone</Button>}
          {ready ? <Button fill onClick={onClose}>Start scanning</Button>
            : <Button fill disabled={bt.state === 'connecting'} onClick={chooseBluetooth}>Choose phone</Button>}
        </div>
      )}>
      <div className="flex w-full flex-col gap-[16px]">
        <div className="flex w-full flex-col gap-[8px]">
          <TabSwitcher tabs={WAYS} value={way} onChange={setWay} />
          <p className="text-body-small leading-[1.2] text-placeholder">{HINT[way]}</p>
        </div>
        {blue ? <Bluetooth /> : <Internet iphone={way === 'iPhone'} />}
      </div>
    </ModalShell>
  )
}

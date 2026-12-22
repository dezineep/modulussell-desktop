// Connect phone: the "Modulus Scan Desktop" app joins over Wi-Fi / internet (scan the QR once) or Bluetooth (pick the
// paired phone once). Either way this browser remembers the phone.
import { useEffect, useState } from 'react'
import Button from './ui/Button'
import ModalShell from './ui/ModalShell'
import Qr from './ui/Qr'
import TabSwitcher from './ui/TabSwitcher'
import { bluetoothWorks, chooseBluetooth, forgetBluetooth, usePhoneBluetooth } from './phoneBluetooth'
import { endOffer, offerLink, phoneScanWorks, unlinkPhone, usePhoneLink } from './phoneScanner'

const WAYS = ['Wi-Fi / internet', 'Bluetooth'] as const
type Way = (typeof WAYS)[number]

function Steps({ steps }: { steps: string[] }) {
  return (
    <ol className="flex w-full flex-col gap-[8px]">
      {steps.map((s, i) => (
        <li key={s} className="flex gap-[8px] text-[14px] leading-[24px] text-[#2b2b2b]">
          <span className="flex size-[24px] shrink-0 items-center justify-center rounded-full bg-[rgba(38,31,142,0.1)] text-[12px] font-medium text-[#261f8e]">{i + 1}</span>{s}
        </li>
      ))}
    </ol>
  )
}
const Status = ({ ok, children }: { ok: boolean; children: string }) => (
  <p role="status" className={`w-full text-[12px] font-medium leading-[1.2] ${ok ? 'text-[#00a108]' : 'text-[#b45309]'}`}>{children}</p>
)
const Note = ({ children }: { children: React.ReactNode }) => <p className="w-full text-[14px] leading-[1.4] text-[#646464]">{children}</p>
const Joined = ({ phone }: { phone: string }) => (
  <Note>Scans from <span className="font-medium text-[#2b2b2b]">{phone}</span> go straight into Sell. Keep Sell open while you scan. The phone connects again by itself next time.</Note>
)

function Internet() {
  const { phone, online, qr } = usePhoneLink()
  useEffect(() => { offerLink(); return endOffer }, [phone])
  if (!phoneScanWorks) return <Note>Open Sell from its https address to connect a phone.</Note>
  return (
    <>
      {phone ? <Joined phone={phone} /> : (
        <>
          <div className="self-center rounded-[20px] border border-[#e4e4e4] p-[8px]">{qr && <Qr data={qr} size={224} label="Connect phone QR" />}</div>
          <Steps steps={['Open Modulus Scan Desktop on your phone', 'Point its camera at this code']} />
        </>
      )}
      <Status ok={online}>{!online ? 'Connecting to the internet…' : phone ? 'Ready for scans' : 'Waiting for your phone…'}</Status>
    </>
  )
}

function Bluetooth() {
  const { phone, state } = usePhoneBluetooth()
  if (!bluetoothWorks) return <Note>Bluetooth needs Google Chrome or Microsoft Edge on a computer. Open Sell there, or use Wi-Fi / internet.</Note>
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
  const [way, setWay] = useState<Way>(bt.phone && !net.phone ? 'Bluetooth' : 'Wi-Fi / internet')
  const blue = way === 'Bluetooth'
  const phone = blue ? bt.phone : net.phone
  const ready = blue ? bt.state === 'on' : !!net.phone
  return (
    <ModalShell title={ready ? 'Phone connected' : 'Connect phone'} subtitle="Use your phone as a barcode scanner" width={480} heightClass="h-[560px]" zClass="z-[60]" onClose={onClose}
      footer={(phone || (blue && bluetoothWorks)) && (
        <div className="flex w-full gap-[8px]">
          {phone && <Button variant="secondary" fill onClick={blue ? forgetBluetooth : unlinkPhone}>Disconnect phone</Button>}
          {ready ? <Button fill onClick={onClose}>Start scanning</Button>
            : <Button fill disabled={bt.state === 'connecting'} onClick={chooseBluetooth}>Choose phone</Button>}
        </div>
      )}>
      <div className="flex w-full flex-col gap-[16px]">
        <div className="flex w-full flex-col gap-[8px]">
          <TabSwitcher tabs={WAYS} value={way} onChange={setWay} />
          <p className="text-[12px] leading-[1.2] text-[#8b8b8b]">{blue ? 'For a phone with no internet' : 'Recommended · most reliable. Mobile data works too'}</p>
        </div>
        {blue ? <Bluetooth /> : <Internet />}
      </div>
    </ModalShell>
  )
}

// The phone scanner works on every page, so its chip sits in the one header (TopBar) and its pop-up is mounted once, in App.
import { useEffect } from 'react'
import { Canvas, StagePortal } from '../nav'
import PhoneLinkModal from './PhoneLinkModal'
import { usePhoneBluetooth } from './phoneBluetooth'
import { phoneLinkOpen, showPhoneLink, usePhoneLink, usePhoneLinkOpen } from './phoneScanner'
import { Keys } from './ui/Kbd'
import { macKeys } from './platform'

/** The linked phone right now, over internet or Bluetooth. */
export function usePhoneStatus(): 'on' | 'waiting' | 'off' {
  const net = usePhoneLink(), bt = usePhoneBluetooth()
  return (net.phone && net.online) || bt.state === 'on' ? 'on' : net.phone || bt.state === 'connecting' ? 'waiting' : 'off'
}

/** Header chip, like the calculator's: icon, status dot (green connected, amber reconnecting) and its keys. */
export function PhoneChip() {
  const status = usePhoneStatus()
  const label = status === 'on' ? 'Phone connected' : status === 'waiting' ? 'Reconnecting phone' : 'Connect phone'
  const tip = macKeys(`${label} (Ctrl B)`)
  return (
    <button type="button" aria-label={tip} title={tip} onClick={() => showPhoneLink(true)}
      className="press tall-no-keys flex h-[42px] shrink-0 items-center justify-center gap-[8px] rounded-[50px] bg-[rgba(33,27,126,0.1)] hover:bg-[rgba(33,27,126,0.16)] px-[12px]">
      <span className="relative shrink-0">
        <img alt="" className="block size-[20px]" src="/figma/hg-smart-phone.svg" />
        {status !== 'off' && <span className={`absolute -right-[2px] -top-[2px] size-[8px] rounded-full ${status === 'on' ? 'bg-[#00a108]' : 'bg-[#b45309]'}`} />}
      </span>
      <Keys k={['Ctrl', 'B']} />
    </button>
  )
}

/** Ctrl B (⌘ B) on every page, also while typing (New Order's cursor lives in its search box), and the pop-up itself. */
export default function PhoneLink() {
  const open = usePhoneLinkOpen()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyB' || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.repeat) return
      // not over another pop-up, except the Barcode scanner's "no phone or scanner connected" state, which offers it
      if (phoneLinkOpen() || (document.querySelector('[data-onboarding], [data-overlay], [aria-modal]') && !document.querySelector('[data-connect-phone]'))) return
      e.preventDefault(); e.stopImmediatePropagation()
      showPhoneLink(true)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])
  // the cursor leaves the page behind (New Order's search box) while the pop-up is open, then goes back
  useEffect(() => {
    if (!open) return
    const was = document.activeElement as HTMLElement | null
    was?.blur()
    return () => { if (was?.isConnected && document.activeElement === document.body) was.focus() }
  }, [open])
  return open && <Canvas overlay><StagePortal><PhoneLinkModal onClose={() => showPhoneLink(false)} /></StagePortal></Canvas>
}

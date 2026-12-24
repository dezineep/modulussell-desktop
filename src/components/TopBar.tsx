// Web/Top Bar · v3 (Figma 3258:66917) — the one 42px header for every page. It keeps 24px free below itself:
// 8px here + the 16px gap every page has between its parts.
// Changes per screen: [back] · title + subtitle · [right]. Home also has Calculator (C).
// Always there: phone scanner (Ctrl B), Help (H), Notifications (I), profile avatar.
import { PhoneChip } from './PhoneLink'
import BackButton from './ui/BackButton'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { StagePortal, useNav } from '../nav'
import CalculatorModal from './CalculatorModal'
import { openQuickBill } from '../screens/newbill/direct'
import NotificationsPopover from './NotificationsPopover'
import EditProfileModal from './EditProfileModal'
import ProfileMenu from './ProfileMenu'
import ModalShell from './ui/ModalShell'
import PopupFooter from './ui/PopupFooter'
import Button from './ui/Button'
import Kbd from './ui/Kbd'
import { useNotificationsState } from './notificationsState'
import { openHelp as openHelpPage, useSettingsState } from '../screens/settings/settingsState'
import Toast from './ui/Toast'

const imgCalc = '/figma/2522ad6b-4a4b-4841-a668-78cddafa433c.svg'
const imgBell = '/figma/f54fcc17-4151-4038-9f6c-712d741da5dc.svg'

type TopBarProps = {
  title: ReactNode
  subtitle?: ReactNode
  onBack?: () => void
  /** key cap under the back arrow; every screen's Esc goes back, so it defaults to Esc */
  backKey?: string
  /** the page has no Esc handling of its own: Esc goes back */
  backOnEsc?: boolean
  /** Home: the Calculator button, and C opens it */
  calculator?: boolean
  /** extra controls placed before the right-hand chips (e.g. header buttons) */
  right?: ReactNode
}

export default function TopBar({ title, subtitle, onBack, backKey = 'Esc', backOnEsc, calculator, right }: TopBarProps) {
  const { go, route, addExpense } = useNav()
  const [calc, setCalc] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false) // avatar → small profile pop-up
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [notifToast, setNotifToast] = useState<{ title: string; detail?: string } | null>(null)
  const { items } = useNotificationsState()
  const { profile } = useSettingsState()
  const hasUnread = items.some(n => n.unread)
  // single keys (skipped while typing, with a pop-up open or modifiers held): H opens Help & support, I opens / closes notifications, C the calculator (Home)
  const openHelp = () => { setCalc(false); setNotifOpen(false); openHelpPage(route, go) }
  const keyRef = useRef({ openHelp, notifOpen, calculator })
  keyRef.current = { openHelp, notifOpen, calculator }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.code !== 'KeyH' && e.code !== 'KeyI' && !(e.code === 'KeyC' && keyRef.current.calculator)) return
      const t = e.target as HTMLElement | null
      if (t?.closest?.('input, textarea, select, [contenteditable="true"]') || document.querySelector('[data-onboarding]')) return
      const k = keyRef.current
      if (e.code === 'KeyI' && k.notifOpen) { e.preventDefault(); setNotifOpen(false); return }
      if (document.querySelector('[data-overlay], [aria-modal]')) return
      e.preventDefault()
      if (e.code === 'KeyH') k.openHelp()
      else if (e.code === 'KeyC') { setNotifOpen(false); setCalc(true) }
      else { setCalc(false); setNotifOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <>
    <div className="relative mb-[8px] flex h-[42px] w-full shrink-0 items-center gap-[8px]">
      {onBack && <BackButton onClick={onBack} keys={backKey} listen={backOnEsc} />}
 <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start leading-[1.1] min-w-px overflow-clip">
 <p className="font-medium text-[20px] text-black tracking-[-0.4px] w-full">{title}</p>
 {subtitle && <div className="font-normal text-[#777] text-[12px] tracking-[-0.24px] w-full">{subtitle}</div>}
      </div>
      {right}
      <PhoneChip />
      {calculator && (
        <button type="button" aria-label="Calculator (C)" title="Calculator (C)" onClick={() => { setNotifOpen(false); setCalc(true) }}
          className="press bg-[rgba(33,27,126,0.1)] hover:bg-[rgba(33,27,126,0.16)] flex items-center justify-center gap-[8px] px-[12px] h-[42px] rounded-[50px] shrink-0">
          <img alt="" className="block size-[20px]" src={imgCalc} />
          <Kbd>C</Kbd>
        </button>
      )}
      <button
        type="button"
        aria-label="Help and support (H)" title="Help and support (H)"
        onClick={openHelp}
        className="press bg-[rgba(33,27,126,0.1)] hover:bg-[rgba(33,27,126,0.16)] flex items-center justify-center p-[8px] rounded-[50px] shrink-0 size-[42px] cursor-pointer"
      >
        <img alt="" className="block size-[20px]" src="/icons/customer-support.svg" />
      </button>
      {(
 <button data-notif-toggle aria-pressed={notifOpen} aria-label="Notifications (I)" title="Notifications (I)" onClick={() => { setCalc(false); setNotifOpen(o => !o) }} className="press bg-[rgba(33,27,126,0.1)] hover:bg-[rgba(33,27,126,0.16)] flex items-center justify-center p-[8px] relative rounded-[50px] shrink-0 size-[42px]">
 <img alt="" className="block size-[20px]" src={imgBell} />
 {hasUnread && <div className="absolute bg-[#f8060a] left-[23px] rounded-[5px] size-[8px] top-[9px]" />}
        </button>
      )}
      <button
        type="button"
        data-profile-toggle
        aria-expanded={menuOpen}
        onClick={() => { setCalc(false); setNotifOpen(false); setMenuOpen(o => !o) }}
        aria-label="Profile"
        title={profile.fullName}
        className="press bg-[#e9e9f4] hover:bg-[#deddf0] flex items-center justify-center rounded-full shrink-0 size-[42px] overflow-hidden cursor-pointer transition-colors"
      >
        {profile.photo ? (
          <img alt={profile.fullName} src={profile.photo} className="size-full object-cover" />
        ) : (
          <p className="font-medium leading-[18px] text-[#261f8e] text-[15px] whitespace-nowrap">{profile.initials}</p>
        )}
      </button>
    </div>
    {calc && (
      <StagePortal>
        <CalculatorModal onClose={() => setCalc(false)}
          onExpense={n => { setCalc(false); addExpense(n ? n.toLocaleString('en-IN') : undefined) }}
          onOrder={n => { setCalc(false); openQuickBill(n); go('newbill') }} />
      </StagePortal>
    )}
    {notifOpen && (
      <StagePortal>
        <NotificationsPopover onClose={() => setNotifOpen(false)} onToast={setNotifToast} />
      </StagePortal>
    )}
    {menuOpen && (
      <StagePortal>
        <ProfileMenu profile={profile} onClose={() => setMenuOpen(false)}
          onShare={() => setNotifToast({ title: 'Store link copied', detail: 'Paste it in WhatsApp or anywhere to share' })}
          onEdit={() => setProfileOpen(true)}
          onLogout={() => setLogoutOpen(true)} />
      </StagePortal>
    )}
    {logoutOpen && (
      <StagePortal>
        <ModalShell width={440} title="Log out of Sell?" subtitle="You can sign in again with your phone number" onClose={() => setLogoutOpen(false)}
          footer={<PopupFooter hints={[]} actions={<>
            <Button size="md" variant="secondary" onClick={() => setLogoutOpen(false)}>Stay signed in</Button>
            <Button size="md" variant="danger" keys="Enter" autoFocus onClick={() => { setLogoutOpen(false); go('welcome') }}>Log out</Button>
          </>} />}>
          <span />
        </ModalShell>
      </StagePortal>
    )}
    {profileOpen && (
      <StagePortal>
        <EditProfileModal
          onClose={() => setProfileOpen(false)}
          onSaved={name => setNotifToast({ title: 'Profile updated', detail: name })}
        />
      </StagePortal>
    )}
    {notifToast && (
      <StagePortal>
        <Toast
          key={notifToast.title + (notifToast.detail ?? '')}
          title={notifToast.title}
          detail={notifToast.detail}
          onClose={() => setNotifToast(null)}
        />
      </StagePortal>
    )}
    </>
  )
}

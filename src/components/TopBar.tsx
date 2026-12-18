// Web/Top Bar · v3 (Figma 3258:66917) — the one 51px header for every page.
// Changes per screen: [back] · title + subtitle · [search] · [right]. (Calculator removed app-wide; prop kept for old callers.)
// Always there: FREE · days-left badge, Help, Notifications, profile avatar.
import { useState, type ReactNode } from 'react'
import { StagePortal, useNav } from '../nav'
import CalculatorPopover from './CalculatorPopover'
import NotificationsPopover from './NotificationsPopover'
import SellPremiumModal from './SellPremiumModal'
import EditProfileModal from './EditProfileModal'
import { useNotificationsState } from './notificationsState'
import { openSettingsAt, useSettingsState } from '../screens/settings/settingsState'
import Toast from './ui/Toast'
import { SearchField } from './ui/Field'

const imgCalc = '/figma/2522ad6b-4a4b-4841-a668-78cddafa433c.svg'
const imgBell = '/figma/f54fcc17-4151-4038-9f6c-712d741da5dc.svg'
const imgBack = '/figma/6dc15152-867c-4a4d-a744-645792a710e2.svg'

export type TopBarProps = {
  title: ReactNode
  subtitle?: ReactNode
  onBack?: () => void
  search?: boolean
  calculator?: boolean
  /** extra controls placed before the right-hand chips (e.g. header buttons) */
  right?: ReactNode
  className?: string
}

export default function TopBar({ title, subtitle, onBack, search, calculator, right, className }: TopBarProps) {
  const { go } = useNav()
  const [calc, setCalc] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [plansOpen, setPlansOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifToast, setNotifToast] = useState<{ title: string; detail?: string } | null>(null)
  const { items } = useNotificationsState()
  const { profile } = useSettingsState()
  const hasUnread = items.some(n => n.unread)
  return (
    <>
    <div className={`flex gap-[8px] items-center relative h-[51px] w-full ${className ?? ''}`}>
      {onBack && (
 <button onClick={onBack} className="bg-[rgba(38,31,142,0.1)] flex items-center justify-center p-[8px] rounded-[50px] shrink-0 size-[42px]">
 <img alt="Back" className="block size-[20px]" src={imgBack} />
        </button>
      )}
 <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start leading-[1.1] min-w-px overflow-clip">
 <p className="font-medium text-[20px] text-black tracking-[-0.4px] w-full">{title}</p>
 {subtitle && <p className="font-normal text-[#777] text-[12px] tracking-[-0.24px] w-full">{subtitle}</p>}
      </div>
      {search && <SearchField placeholder="Search orders, products, customers" className="w-[428px]" />}
      {right}
      {(
        <button
          type="button"
          onClick={() => { setCalc(false); setNotifOpen(false); setPlansOpen(true) }}
          className="press bg-[rgba(38,31,142,0.1)] hover:bg-[rgba(38,31,142,0.16)] cursor-pointer flex gap-[8px] items-center p-[8px] rounded-[999px] shrink-0 transition-colors"
        >
          <div className="bg-[#261f8e] flex items-start overflow-clip p-[6px] rounded-[999px] shrink-0 pro-pulse">
            <p className="font-semibold leading-[normal] text-[11px] text-white whitespace-nowrap">FREE</p>
          </div>
          <p className="font-medium leading-[normal] text-[#261f8e] text-[14px] whitespace-nowrap">8 days left</p>
        </button>
      )}
      {false && calculator && (
 <button data-calc-toggle aria-pressed={calc} onClick={() => { setNotifOpen(false); setCalc(c => !c) }} className="press bg-[rgba(33,27,126,0.1)] hover:bg-[rgba(33,27,126,0.16)] flex items-center justify-center p-[8px] rounded-[50px] shrink-0 size-[42px]">
 <img alt="Calculator" className="block size-[20px]" src={imgCalc} />
        </button>
      )}
      <button
        type="button"
        aria-label="Help and support"
        onClick={() => { setCalc(false); setNotifOpen(false); openSettingsAt('settings', 'help-support'); go('settings') }}
        className="press bg-[rgba(33,27,126,0.1)] hover:bg-[rgba(33,27,126,0.16)] flex items-center justify-center p-[8px] rounded-[50px] shrink-0 size-[42px] cursor-pointer"
      >
        <img alt="" className="block size-[20px]" src="/icons/customer-support.svg" />
      </button>
      {(
 <button data-notif-toggle aria-pressed={notifOpen} aria-label="Notifications" onClick={() => { setCalc(false); setNotifOpen(o => !o) }} className="press bg-[rgba(33,27,126,0.1)] hover:bg-[rgba(33,27,126,0.16)] flex items-center justify-center p-[8px] relative rounded-[50px] shrink-0 size-[42px]">
 <img alt="" className="block size-[20px]" src={imgBell} />
 {hasUnread && <div className="absolute bg-[#f8060a] left-[23px] rounded-[5px] size-[8px] top-[9px]" />}
        </button>
      )}
      <button
        type="button"
        onClick={() => { setCalc(false); setNotifOpen(false); setProfileOpen(true) }}
        aria-label="Edit profile"
        title={`${profile.fullName} · Edit profile`}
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
        <CalculatorPopover onClose={() => setCalc(false)} onCreateOrder={() => { setCalc(false); go('newbill') }} />
      </StagePortal>
    )}
    {notifOpen && (
      <StagePortal>
        <NotificationsPopover onClose={() => setNotifOpen(false)} onToast={setNotifToast} />
      </StagePortal>
    )}
    {plansOpen && (
      <StagePortal>
        <SellPremiumModal
          onClose={() => setPlansOpen(false)}
          onContinue={({ plan, billing }) => {
            const price = billing === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice
            const unit = billing === 'monthly' ? 'month' : 'year'
            setNotifToast({
              title: `Sell ${plan.name} selected`,
              detail: `${price}/${unit}${billing === 'yearly' ? ' + 1 extra month free' : ''} · ready for checkout`,
            })
          }}
        />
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
          className="absolute bottom-[24px] left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] z-[60]"
        />
      </StagePortal>
    )}
    </>
  )
}

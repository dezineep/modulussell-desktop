// Modal · Edit profile (Figma 3729:81505) — triggered from TopBar avatar ("SD") or Store info.
import { useEffect, useRef, useState } from 'react'
import { FrameBox } from '../nav'
import { computeInitials, patchSettings, useSettingsState } from '../screens/settings/settingsState'
import Button from './ui/Button'
import CloseButton from './ui/CloseButton'
import { TextField } from './ui/Field'
import Overlay from './ui/Overlay'
import PopupFooter from './ui/PopupFooter'

const IMG_CAMERA = '/figma/st-e38062b7cdd3223d.svg'
const IMG_LOCKED = '/figma/st-d83ccffa8531392f.svg'
const IMG_ELLIPSE = '/figma/st-715b6d18e644371e.svg'

export default function EditProfileModal({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved?: (name: string) => void
}) {
  const { profile } = useSettingsState()
  const [fullName, setFullName] = useState(profile.fullName)
  const [email, setEmail] = useState(profile.email)
  const [photo, setPhoto] = useState<string | null>(profile.photo)
  const fileRef = useRef<HTMLInputElement>(null)

  const initials = computeInitials(fullName)
  const canSave = fullName.trim().length >= 2

  const handleSave = () => {
    if (!canSave) return
    const cleaned = fullName.trim()
    patchSettings(prev => ({
      ...prev,
      profile: {
        ...prev.profile,
        fullName: cleaned,
        initials: computeInitials(cleaned),
        email: email.trim(),
        photo,
      },
    }))
    onSaved?.(cleaned)
    onClose()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        handleSave()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <>
      <Overlay onClick={onClose} />
      <FrameBox className="flex items-center justify-center">
        <div
          className="relative z-10 w-[600px] bg-white rounded-[28px] p-[28px] flex flex-col gap-[24px] shadow-[0_24px_60px_rgba(0,0,0,0.2)] pop-in"
        >
        <div className="flex items-center gap-[12px] w-full">
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <h2 className="font-medium text-[20px] text-black tracking-[-0.4px] leading-[1.1]">Edit profile</h2>
            <p className="font-normal text-[12px] text-[#777] tracking-[-0.24px] leading-[1.1]">
              Your name and login details
            </p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <div className="flex flex-col gap-[16px] w-full">
          <div className="flex flex-col items-center gap-[10px] py-[8px]">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={e => {
                const f = e.target.files?.[0]
                if (!f) return
                const r = new FileReader()
                r.onload = () => setPhoto(typeof r.result === 'string' ? r.result : null)
                r.readAsDataURL(f)
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="group relative size-[96px] cursor-pointer focus:outline-none"
            >
              {photo ? (
                <img alt={fullName} src={photo} className="size-[96px] rounded-full object-cover border border-[#e4e4e4]" />
              ) : (
                <>
                  <img alt="" src={IMG_ELLIPSE} className="size-[96px]" />
                  <span className="absolute inset-0 flex items-center justify-center font-semibold text-[32px] text-[#261f8e]">
                    {initials}
                  </span>
                </>
              )}
              <span className="absolute left-[66px] top-[64px] size-[34px] rounded-[17px] bg-white border border-[#6b6b6b] flex items-center justify-center group-hover:border-[#261f8e] transition-colors">
                <img alt="" src={IMG_CAMERA} className="size-[18px]" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="font-medium text-[12px] text-[#261f8e] hover:underline cursor-pointer"
            >
              Change photo
            </button>
          </div>

          <div className="flex flex-col gap-[4px] w-full">
            <label className="font-medium text-[12px] text-[#646464] tracking-[-0.24px] leading-[1.2]">
              Full name
            </label>
            <TextField value={fullName} onChange={setFullName} placeholder="Your full name" />
            <p className="font-normal text-[12px] text-[#8a8989] tracking-[-0.24px] leading-[1.2]">
              Shown to your team and on bills you create
            </p>
          </div>

          <div className="flex flex-col gap-[4px] w-full">
            <label className="font-medium text-[12px] text-[#646464] tracking-[-0.24px] leading-[1.2]">
              Mobile number
            </label>
            <div className="bg-[#f4f4f6] border border-[#e4e4e4] flex items-center gap-[8px] p-[16px] rounded-[20px] w-full">
              <span className="flex-1 text-[16px] text-[#8a8989] tracking-[-0.32px] leading-[1.2]">
                {profile.phone}
              </span>
              <img alt="Locked" src={IMG_LOCKED} className="size-[20px] shrink-0" />
            </div>
            <p className="font-normal text-[12px] text-[#8a8989] tracking-[-0.24px] leading-[1.2]">
              Used to log in. Contact support to change it.
            </p>
          </div>

          <div className="flex flex-col gap-[4px] w-full">
            <label className="font-medium text-[12px] text-[#646464] tracking-[-0.24px] leading-[1.2]">
              Email (optional)
            </label>
            <TextField
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              inputProps={{ type: 'email' }}
            />
            <p className="font-normal text-[12px] text-[#8a8989] tracking-[-0.24px] leading-[1.2]">
              For bill copies and reports
            </p>
          </div>
        </div>

        <PopupFooter
          hints={[
            { k: 'Esc', label: 'Cancel' },
            { k: 'Ctrl', icon: '/figma/st-8d331351c0189357.svg', label: 'Save changes' },
          ]}
          actions={
            <>
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" disabled={!canSave} onClick={handleSave}>
                Save changes
              </Button>
            </>
          }
        />
        </div>
      </FrameBox>
    </>
  )
}

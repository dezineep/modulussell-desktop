// Profile pop-up under the top-bar avatar (mobile 3114:20020): who is signed in, then Share · Edit profile · Log out.
// Keys: ↑ ↓ move, Enter opens, Esc closes (no hint row: it is a small menu). Clicking outside closes it.
import { Fragment, useEffect, useRef, useState } from 'react'
import { useExit } from './ui/useExit'
import DottedLine from './ui/DottedLine'

type Profile = { fullName: string; initials: string; phone: string; photo?: string | null }
type Item = { id: 'share' | 'edit' | 'logout'; title: string; sub: string; danger?: boolean }

const ITEMS: Item[] = [
  { id: 'share', title: 'Share', sub: 'Send your store link to customers' },
  { id: 'edit', title: 'Edit profile', sub: 'Name, phone number and photo' },
  { id: 'logout', title: 'Log out', sub: 'Sign out of Sell on this computer', danger: true },
]

/** Hugeicons stroke icons (share-08, pencil-edit-02, logout-03) */
const ICON: Record<Item['id'], string> = {
  share: 'M20.4 8.1 13.5 3v3.3C7 6.8 4 11.3 3.5 18c1.9-3.3 4.6-4.9 10-5v3.3l6.9-5.1a1.6 1.6 0 0 0 0-3.1Z',
  edit: 'M15.2 4.8 19.2 8.8M4 20l1-4.2L16.6 4.2a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19 4 20Z',
  logout: 'M14 3.1A9 9 0 1 0 14 20.9M21 12H11m10 0-3-3m3 3-3 3',
}

export default function ProfileMenu({ profile, role = 'Owner', onShare, onEdit, onLogout, onClose }: {
  profile: Profile; role?: string
  onShare: () => void; onEdit: () => void; onLogout: () => void; onClose: () => void
}) {
  const [closing, close] = useExit(onClose)
  const [cur, setCur] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const run = (id: Item['id']) => { close(); ({ share: onShare, edit: onEdit, logout: onLogout })[id]() }
  const live = useRef({ cur, run, close }); live.current = { cur, run, close }

  useEffect(() => {
    const down = (e: MouseEvent) => {
      const t = e.target as Element
      if (box.current && !box.current.contains(t) && !t.closest?.('[data-profile-toggle]')) live.current.close()
    }
    const key = (e: KeyboardEvent) => {
      const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      if (d) { e.preventDefault(); setCur(c => (c + d + ITEMS.length) % ITEMS.length) }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); live.current.run(ITEMS[live.current.cur].id) }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); live.current.close() }
    }
    document.addEventListener('mousedown', down)
    window.addEventListener('keydown', key, true)
    return () => { document.removeEventListener('mousedown', down); window.removeEventListener('keydown', key, true) }
  }, [])

  return (
    <div ref={box} role="menu" aria-label="Profile"
      className={`absolute right-[32px] top-[88px] z-50 flex w-[300px] flex-col gap-[4px] rounded-[16px] bg-white p-[8px] shadow-[0_24px_60px_rgba(0,0,0,0.16)] ${closing ? 'pop-out' : 'pop-in'}`}>
      <div className="flex items-center gap-[8px] p-[8px]">
        <span className="flex size-[40px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e9e9f4]">
          {profile.photo ? <img alt="" src={profile.photo} className="size-full object-cover" /> : <span className="text-[14px] font-medium text-[#261f8e]">{profile.initials}</span>}
        </span>
        <span className="flex min-w-0 flex-col gap-[4px]">
          <span className="truncate text-[14px] font-medium text-black">{profile.fullName}</span>
          <span className="flex items-center gap-[8px] text-[12px] text-[#757575]">
            {profile.phone}
            <span className="rounded-[30px] bg-[rgba(38,31,142,0.08)] px-[8px] py-[4px] text-[11px] font-medium leading-none text-[#261f8e]">{role}</span>
          </span>
        </span>
      </div>
      <DottedLine className="mx-[8px] !w-auto" />
      <div className="flex flex-col">
        {ITEMS.map((it, i) => (
          <Fragment key={it.id}>
            {i > 0 && <DottedLine className="mx-[8px] mt-[4px] !w-auto" />}
            <button type="button" role="menuitem" onClick={() => run(it.id)} onMouseEnter={() => setCur(i)}
              className={`mt-[4px] flex items-center gap-[8px] rounded-[8px] p-[8px] text-left ${i === cur ? 'bg-[#f7f7fb]' : ''}`}>
              <svg viewBox="0 0 24 24" className={`size-[18px] shrink-0 ${it.danger ? 'text-[#f20004]' : 'text-[#646464]'}`} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d={ICON[it.id]} /></svg>
              <span className="flex flex-col gap-[4px]">
                <span className={`text-[14px] font-medium leading-none ${it.danger ? 'text-[#f20004]' : 'text-black'}`}>{it.title}</span>
                <span className="text-[12px] leading-none text-[#757575]">{it.sub}</span>
              </span>
            </button>
          </Fragment>
        ))}
      </div>
    </div>
  )
}

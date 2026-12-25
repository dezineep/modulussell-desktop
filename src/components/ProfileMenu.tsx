// Profile pop-up under the top-bar avatar (mobile 3114:20020): who is signed in, then Share · Edit profile · Log out.
// Keys: ↑ ↓ move, Enter opens, Esc closes (no hint row: it is a small menu). Clicking outside closes it.
import { useEffect, useRef, useState } from 'react'
import { useExit } from './ui/useExit'
import Avatar from './ui/Avatar'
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
  share: 'M21 6.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 17.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8.73 10.75l6.5-3M8.73 13.25l6.5 3',
  edit: 'M19.0176 7.78591L13.7837 13.0198C12.7384 14.0651 12.2158 14.5877 11.5789 14.9436C10.942 15.2995 9.43809 15.6576 8 16C8.3424 14.5619 8.70047 13.058 9.05637 12.4211C9.41226 11.7842 9.93493 11.2616 10.9802 10.2163L16.2141 4.98239L17.6158 3.58063C18.39 2.80646 19.6452 2.80646 20.4194 3.58063C21.1935 4.3548 21.1935 5.60998 20.4194 6.38415L19.0176 7.78591ZM16.2141 4.98239L19.0176 7.78591M21 12C21 16.2426 21 18.364 19.682 19.682C18.364 21 16.2426 21 12 21C7.75736 21 5.63604 21 4.31802 19.682C3 18.364 3 16.2426 3 12C3 7.75736 3 5.63604 4.31802 4.31802C5.63604 3 7.75736 3 12 3',
  logout: 'M18 18C18 18.4644 18 18.6965 17.978 18.8918C17.7952 20.5145 16.5145 21.7952 14.8919 21.978C14.6965 22 14.4644 22 14 22H11C7.70017 22 6.05025 22 5.02513 20.9749C4 19.9498 4 18.2998 4 15L4.00001 8.99998C4.00001 5.70016 4.00003 4.05024 5.02514 3.02512C6.05027 2 7.70018 2 11 2H14C14.4644 2 14.6965 2 14.8919 2.02201C16.5145 2.20483 17.7952 3.48547 17.978 5.10816C18 5.30347 18 5.53565 18 6M9.5 13.501C9.03406 13.501 8.80109 13.501 8.61732 13.4249C8.37229 13.3234 8.17761 13.1287 8.07612 12.8837C8 12.6999 8 12.4669 8 12.001C8 11.535 8 11.3021 8.07612 11.1183C8.17761 10.8733 8.37229 10.6786 8.61732 10.5771C8.80109 10.501 9.03406 10.501 9.5 10.501H14.5C14.5 8.69318 14.5018 7.78844 15.0623 7.52822C15.0829 7.51869 15.1037 7.50985 15.1249 7.50171C15.7045 7.27876 16.3999 7.90018 17.7907 9.14301C19.2576 10.4538 19.9912 11.1289 20 11.957C19.9912 12.7851 19.2576 13.4602 17.7907 14.7711C16.3999 16.0139 15.7045 16.6353 15.1249 16.4124C15.1037 16.4042 15.0829 16.3954 15.0623 16.3858C14.511 16.1299 14.5002 15.2503 14.5 13.501H9.5Z',
}

/** Avatar and icons share one 40px column, so every line of text starts at the same edge */
const ROW = 'flex w-full items-center gap-[16px] rounded-[12px] p-[8px] text-left'

const Lines = ({ title, sub, danger }: { title: string; sub: string; danger?: boolean }) => (
  <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
    <span className={`truncate text-body-medium font-medium leading-[1.2] ${danger ? 'text-danger-500' : 'text-ink'}`}>{title}</span>
    <span className="truncate text-body-small leading-[1.2] text-tertiary">{sub}</span>
  </span>
)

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
      className={`absolute right-[32px] top-[88px] z-50 flex w-[336px] flex-col gap-[8px] rounded-[20px] bg-surface p-[8px] shadow-[0_24px_60px_--alpha(var(--color-black)/16%)] ${closing ? 'pop-out' : 'pop-in'}`}>
      <div className={ROW}>
        <Avatar name={profile.fullName} size="md" className="overflow-hidden">
          {profile.photo ? <img alt="" src={profile.photo} className="size-full object-cover" /> : profile.initials}
        </Avatar>
        <Lines title={profile.fullName} sub={profile.phone} />
        <span className="shrink-0 rounded-[30px] bg-brand/8 px-[8px] py-[4px] text-body-small font-medium leading-none text-brand">{role}</span>
      </div>
      <DottedLine className="mx-[8px] !w-auto" />
      <div className="flex flex-col">
        {ITEMS.map((it, i) => (
          <button key={it.id} type="button" role="menuitem" onClick={() => run(it.id)} onMouseEnter={() => setCur(i)}
            className={`${ROW} ${i === cur ? 'bg-brand-subtle' : ''}`}>
            <span className={`flex w-[40px] shrink-0 justify-center ${it.danger ? 'text-danger-500' : 'text-secondary'}`}>
              <svg aria-hidden viewBox="0 0 24 24" className="size-[24px]" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d={ICON[it.id]} /></svg>
            </span>
            <Lines title={it.title} sub={it.sub} danger={it.danger} />
          </button>
        ))}
      </div>
    </div>
  )
}

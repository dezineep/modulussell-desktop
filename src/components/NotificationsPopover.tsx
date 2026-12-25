// 23 · Notifications (Figma 3852:83716 — N1 3852:84365, N2 3852:85369, N3 3852:86332):
// Top-bar pop-over anchored right under the bell button (x=892, y=87, w=480, max-h=780).
// Supports category filter chips, mark-all-read, click-to-read + navigate, and the N3 browser-notifications banner.
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { useActiveStore } from '../data/activeStore'
import FilterChips from './ui/FilterChips'
import { useNav, useStage } from '../nav'
import { useExit } from './ui/useExit'
import {
  enableBrowserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  useNotificationsState,
  type NotificationFilter,
  type NotificationGroup,
  type NotificationItem,
} from './notificationsState'

const imgLine89 = '/figma/f6a68e86-16f9-416a-8db5-899997f669b3.svg'
const imgUnreadDot = '/figma/65bad458-7478-4a24-98fd-ef199cc1d7c8.svg'
const imgLine15 = '/figma/a60e55e9-deef-41d9-adb4-fba9be5d35ab.svg'
const imgIllusNotificationsOff = '/figma/f463addb-594d-4936-a494-99735b3b3b8e.svg'

const ICONS: Record<NotificationItem['icon'], string> = {
  'shopping-bag': '/figma/bbdb2681-97fa-453a-86fd-ebe20ff52163.svg',
  'money-receive': '/figma/dd31c63c-cf3f-4e87-afa9-b35fabc6533c.svg',
  'delivery-truck': '/figma/dc763f0b-b6b9-4544-9fb6-5377ea5c4d8d.svg',
  'return-request': '/figma/8fdc3cbe-c405-4241-8e42-01872bda44ab.svg',
  bank: '/figma/7d7d2735-827d-456c-b0c6-2f5619498fb3.svg',
  'package-remove': '/figma/e618c294-5046-450e-a7d3-5d0ecc870abb.svg',
  'cancel-circle': '/figma/e2235d9a-3b3d-42d6-ba74-6d6c9f1bfea8.svg',
  'security-check': '/figma/931def10-fded-412f-8818-b3d2a8db4518.svg',
  'user-add': '/figma/98ae8787-88f1-431d-a2f4-7a7e99eb0a8f.svg',
}

// Icons whose source SVG uses navy/red strokes (originally unread rows); muted to #939393 once marked read.
const COLORED_ICONS = new Set<NotificationItem['icon']>(['shopping-bag', 'money-receive', 'return-request'])

const CATEGORIES = ['Orders', 'Payments', 'Delivery', 'Stock'] as const

const GROUPS: NotificationGroup[] = ['Today', 'Yesterday', 'Earlier']

function NotificationRow({
  item,
  index,
  onSelect,
}: {
  item: NotificationItem
  index: number
  onSelect: (item: NotificationItem) => void
}) {
  const muteColoredIcon = !item.unread && COLORED_ICONS.has(item.icon)
  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      style={{ animationDelay: `${Math.min(index, 6) * 28}ms` }}
      className="row-in group -mx-[8px] flex w-[calc(100%+16px)] items-start justify-between rounded-[12px] px-[8px] py-[16px] text-left transition-colors duration-150 hover:bg-neutral-30"
    >
      <div className="flex flex-[1_0_0] items-start gap-[12px] min-w-px">
        <img
          alt=""
          src={ICONS[item.icon]}
          className={`block size-[24px] shrink-0 transition-[filter,opacity] duration-200 ${muteColoredIcon ? 'brightness-0 opacity-[0.42]' : ''}`}
        />
        <div className="flex flex-[1_0_0] flex-col items-start justify-center gap-[4px] min-w-px">
          <p
            className={`w-full font-medium leading-[1.2] text-body-large tracking-[-0.4px] transition-colors duration-200 ${
              item.unread ? 'text-ink' : 'text-neutral-710'
            }`}
          >
            {item.title}
          </p>
          {item.description && (
            <p className="w-full font-normal leading-[normal] text-neutral-470 text-body-small">
              {item.description}
            </p>
          )}
          <div className="flex w-full flex-wrap items-center gap-[2px_4px]">
            {item.meta.map((part, i) => (
              <Fragment key={i}>
                {i > 0 && <div className="size-[4px] shrink-0 rounded-[2px] bg-neutral-360" />}
                <p className="font-normal leading-[normal] text-neutral-470 text-body-small whitespace-nowrap">
                  {part}
                </p>
              </Fragment>
            ))}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-[6px]">
        <p className="font-normal leading-[normal] text-neutral-470 text-body-small whitespace-nowrap">
          {item.time}
        </p>
        {item.unread && (
          <img alt="Unread" className="block size-[8px] shrink-0" src={imgUnreadDot} />
        )}
      </div>
    </button>
  )
}

export default function NotificationsPopover({
  onClose,
  onToast,
}: {
  onClose: () => void
  onToast?: (toast: { title: string; detail?: string }) => void
}) {
  const store = useActiveStore()
  const { go } = useNav()
  const { height } = useStage()
  const { items, browserOn } = useNotificationsState()
  const [filter, setFilter] = useState<NotificationFilter>('All')
  const [closing, close] = useExit(onClose)
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(close)
  closeRef.current = close

  useEffect(() => {
    const down = (e: MouseEvent) => {
      const t = e.target as Element
      if (ref.current && !ref.current.contains(t) && !t.closest?.('[data-notif-toggle]')) closeRef.current()
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeRef.current()
      }
    }
    const timer = setTimeout(() => document.addEventListener('mousedown', down))
    window.addEventListener('keydown', key, true)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('mousedown', down)
      window.removeEventListener('keydown', key, true)
    }
  }, [])

  const unreadCount = useMemo(() => items.filter(n => n.unread).length, [items])

  // only what there is: no chips that count nothing
  const chips = useMemo((): { id: NotificationFilter; label: string }[] => [{ id: 'All', label: 'All' }, ...CATEGORIES.flatMap(c => {
    const n = items.filter(x => x.category === c).length
    return n ? [{ id: c, label: `${c} · ${n}` }] : []
  })], [items])

  const grouped = useMemo(() => {
    const visible = filter === 'All' ? items : items.filter(n => n.category === filter)
    return GROUPS.map(group => ({
      group,
      rows: visible.filter(n => n.group === group),
    })).filter(g => g.rows.length > 0)
  }, [items, filter])

  const handleTurnOn = () => {
    enableBrowserNotifications()
    onToast?.({
      title: 'Browser notifications turned on',
      detail: 'You’ll hear about new orders and payments even in a background tab.',
    })
  }

  const handleMarkAllRead = () => {
    if (unreadCount === 0) return
    markAllNotificationsRead()
    onToast?.({ title: 'All notifications marked read' })
  }

  const handleSelect = (item: NotificationItem) => {
    markNotificationRead(item.id)
    if (item.target) {
      onClose()
      go(item.target)
    }
  }

  // Figma draws max 780px at top 87px on a 1024 frame; keep 16px bottom breathing room on shorter windows.
  const maxHeight = Math.min(780, Math.max(360, height - 87 - 16))

  return (
    <div
      ref={ref}
      style={{ maxHeight }}
      className={`absolute right-[68px] top-[87px] origin-top-right z-20 flex w-[480px] flex-col items-start gap-[16px] overflow-clip rounded-[20px] border border-solid border-default bg-surface px-[24px] pt-[24px] shadow-[0px_16px_48px_0px_--alpha(var(--color-brand)/16%)] ${
        closing ? 'pop-out' : 'pop-in'
      }`}
    >
      <div className="flex w-full shrink-0 items-center gap-[8px] overflow-clip">
        <div className="flex flex-[1_0_0] items-center min-w-px">
          <div className="flex shrink-0 flex-col items-start gap-[4px]">
            <p className="font-medium leading-[1.1] text-heading-h2 text-ink tracking-[-0.4px] whitespace-nowrap">
              Notifications
            </p>
            <p className="font-normal leading-[1.1] text-tertiary text-body-small tracking-[-0.24px] whitespace-nowrap">
              {store.name} · {unreadCount} unread
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleMarkAllRead}
          disabled={unreadCount === 0}
          className={`flex shrink-0 flex-col items-start gap-[2px] transition-opacity duration-150 ${
            unreadCount === 0 ? 'opacity-40 cursor-default' : 'press hover:opacity-80'
          }`}
        >
          <span className="font-medium leading-[1.2] text-brand text-body-medium tracking-[-0.28px] whitespace-nowrap">
            Mark all read
          </span>
          <div className="relative h-0 w-full shrink-0">
            <div className="absolute inset-[-1px_0_0_0]">
              <img alt="" className="block max-w-none size-full" src={imgLine89} />
            </div>
          </div>
        </button>
      </div>

      {!browserOn && (
        <div className="fade-in flex w-full shrink-0 items-center gap-[8px] overflow-clip rounded-[15px] border border-solid border-neutral-300 bg-surface px-[14px] py-[16px] shadow-[1px_3px_0px_0px_var(--color-neutral-300)]">
          <div className="flex flex-[1_0_0] items-center gap-[8px] min-w-px">
            <img alt="" className="block size-[44px] shrink-0" src={imgIllusNotificationsOff} />
            <div className="flex flex-[1_0_0] flex-col items-start gap-[3px] min-w-px overflow-clip">
              <p className="w-full font-medium leading-[1.2] text-body-medium-plus text-ink tracking-[-0.3px]">
                Browser notifications are off
              </p>
              <p className="w-full font-normal leading-[1.4] text-muted text-body-small tracking-[-0.24px]">
                Turn them on to hear about new orders and payments, even when Sell is in a background tab.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleTurnOn}
            className="press flex shrink-0 items-center justify-center gap-[4px] rounded-[30px] bg-brand px-[16px] py-[8px] transition-colors duration-150 hover:bg-primary-750"
          >
            <span className="font-medium leading-[1.2] text-body-medium text-inverse tracking-[-0.42px] whitespace-nowrap">
              Turn On
            </span>
          </button>
        </div>
      )}

      {chips.length > 2 && <FilterChips options={chips} value={filter} onChange={setFilter} />}

      <div
        key={filter}
        className="flex w-full min-h-0 flex-shrink flex-col items-start gap-[20px] overflow-y-auto slim-scrollbar edge-bar pb-[24px]"
      >
        {grouped.map(({ group, rows }) => (
          <div key={group} className="flex w-full shrink-0 flex-col items-start gap-[8px]">
            <p className="font-medium leading-[normal] text-body-large text-ink whitespace-nowrap">
              {group}
            </p>
            <div className="flex w-full shrink-0 flex-col items-start">
              {rows.map((item, idx) => (
                <Fragment key={item.id}>
                  {idx > 0 && (
                    <div className="relative h-0 w-full shrink-0">
                      <div className="absolute inset-[-1px_0_0_0]">
                        <img alt="" className="block max-w-none size-full" src={imgLine15} />
                      </div>
                    </div>
                  )}
                  <NotificationRow item={item} index={idx} onSelect={handleSelect} />
                </Fragment>
              ))}
            </div>
          </div>
        ))}
        {grouped.length === 0 && (
          <p className="w-full py-[32px] text-center font-normal text-neutral-470 text-body-small-plus">
            {items.length ? 'No notifications in this category' : 'New orders, payments and low stock will show here'}
          </p>
        )}
      </div>
    </div>
  )
}

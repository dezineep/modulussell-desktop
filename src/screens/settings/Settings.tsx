// Store Profile & Settings hub (Figma 3465:62431 — screens 15 through 18h2).
// Houses left Store Profile nav rail (Store info, Team, Payments, Settings, Practice shop, Learn in 1 minute),
// active tab content, EditProfileModal, and LearnTutorials overview + Reel player.
import { leavePage } from '../../components/ui/discardGuard'
import { useState } from 'react'
import { Stage, StagePortal } from '../../nav'
import TopBar from '../../components/TopBar'
import { useActiveStore } from '../../data/activeStore'
import { useBuyStatus } from '../home/data'
import Toast from '../../components/ui/Toast'
import DemoShopModal from '../onboarding/DemoShopModal'
import StoreInfoTab from './StoreInfoTab'
import TeamTab from './TeamTab'
import PaymentsTab from './PaymentsTab'
import SettingsPrefsTab from './SettingsPrefsTab'
import { LEARN_VIDEOS, LearnLayers } from './LearnTutorialsModal'
import { patchSettings, setSettingsTab, switchPractice, useSettingsState, type SettingsTab } from './settingsState'

const A = {
  storeInfo: '/figma/st-d7b003a426d0a2b6.svg',
  storeInfoActive: '/figma/st-95d4ceb76d47103c.svg',
  team: '/figma/st-7d1495eb9dd998cb.svg',
  teamActive: '/figma/st-8e66eeb7d4fa1fc8.svg',
  payments: '/figma/st-c9c9a9e86154dfaa.svg',
  paymentsActive: '/figma/st-05339f20e8d9f939.svg',
  settings: '/figma/hg-settings-01.svg',
  settingsActive: '/figma/st-86864840c06b45a4.svg',
  practiceShop: '/figma/st-0298f508b44effcc.svg',
  playCircle: '/figma/st-e85c31acefac18ab.svg',
  arrowRight: '/figma/st-8d46db565dbc9104.svg',
}

export default function Settings() {
  const store = useActiveStore(), hasBuy = useBuyStatus() !== 'none'
  const { tab, practiceShop, learn } = useSettingsState()
  const [toast, setToast] = useState<{ title: string; detail?: string } | null>(null)
  const [demoOpen, setDemoOpen] = useState(false)

  const navItems: { key: SettingsTab; label: string; icon: string; activeIcon: string }[] = [
    { key: 'store-info', label: 'Store info', icon: A.storeInfo, activeIcon: A.storeInfoActive },
    { key: 'team', label: 'Team', icon: A.team, activeIcon: A.teamActive },
    { key: 'payments', label: 'Payments', icon: A.payments, activeIcon: A.paymentsActive },
    { key: 'settings', label: 'Settings', icon: A.settings, activeIcon: A.settingsActive },
  ]

  return (
    <Stage>
      <main className="absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[16px] overflow-y-clip">
        <TopBar title="Store Profile" subtitle="Account, store, payments and settings" />

        {practiceShop && (
          <div className="bg-brand-tint border border-brand/25 rounded-[14px] px-[14px] py-[8px] flex items-center justify-between gap-[12px] shrink-0">
            <p className="text-body-small-plus text-brand font-medium">
              Practice shop mode is on — sample products, bills, and orders are active so you can safely test every feature.
            </p>
            <button
              type="button"
              onClick={() => {
                switchPractice(false)
                setToast({ title: 'Returned to live shop', detail: store.name })
              }}
              className="text-body-small font-semibold text-brand bg-surface rounded-[999px] px-[12px] py-[4px] border border-brand/25 cursor-pointer shrink-0"
            >
              Exit practice
            </button>
          </div>
        )}

        <div className="flex gap-[20px] items-start flex-1 min-h-0">
          {/* Left Navigation Column (264px matching Figma 5356:*) */}
          <div className="flex flex-col gap-[16px] w-[264px] shrink-0 overflow-y-auto slim-scrollbar max-h-full pb-[16px]">
            <div className="bg-surface border border-default rounded-[15px] p-[12px] flex flex-col gap-[4px] w-full">
              <button
                type="button"
                onClick={() => leavePage(() => setSettingsTab('store-info'))}
                className="flex items-center gap-[8px] px-[4px] pb-[4px] w-full text-left cursor-pointer"
              >
                {store.avatar ? (
                  <img alt={store.name} src={store.avatar} className="size-[44px] rounded-[30px] object-cover shrink-0 border border-primary-90" />
                ) : (
                  <span className="flex size-[44px] shrink-0 items-center justify-center rounded-full bg-brand-subtle">
                    <img alt="" className="size-[24px]" src="/figma/sw-store-outline.svg" />
                  </span>
                )}
                <div className="flex flex-1 flex-col gap-[3px] min-w-0">
                  <p className="font-medium text-caption text-brand tracking-[-0.3px] leading-[normal]">
                    Current store
                  </p>
                  <p className="font-semibold text-heading-h2 text-ink tracking-[-0.4px] leading-[normal] truncate">
                    {store.name}
                  </p>
                  <p className="font-normal text-body-small text-muted tracking-[-0.24px] leading-[1.2] truncate">
                    {store.location}
                    {hasBuy ? ' · BUY' : ''}
                  </p>
                </div>
              </button>

              <div className="h-[8px]" />
              <div className="h-px w-full bg-neutral-200" />
              <div className="h-[4px]" />

              {navItems.map(it => {
                const active = tab === it.key
                return (
                  <button
                    key={it.key}
                    type="button"
                    onClick={() => leavePage(() => setSettingsTab(it.key))}
                    className={`flex items-center gap-[10px] px-[12px] py-[10px] rounded-[12px] w-full text-left cursor-pointer transition-colors ${
                      active ? 'bg-primary-700/6' : 'hover:bg-neutral-30'
                    }`}
                  >
                    <img alt="" src={active ? it.activeIcon : it.icon} className="size-[20px] shrink-0" />
                    <span className={`text-body-medium ${active ? 'font-medium text-brand' : 'font-normal text-label'}`}>
                      {it.label}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Try a practice shop card */}
            <button
              type="button"
              onClick={() => {
                if (!practiceShop) { setDemoOpen(true); return }
                switchPractice(false)
                setToast({ title: 'Back to live shop', detail: store.name })
              }}
              className={`bg-surface border rounded-[15px] px-[16px] py-[8px] flex items-center gap-[12px] w-full text-left cursor-pointer transition-colors ${
                practiceShop ? 'border-brand bg-neutral-20' : 'border-default hover:border-slate-300'
              }`}
            >
              <div className="h-[48px] w-[43px] flex items-center justify-center shrink-0">
                <img alt="" src={A.practiceShop} className="w-[38px] h-[34px]" />
              </div>
              <div className="flex flex-1 flex-col gap-[2px] min-w-0">
                <p className="font-medium text-body-medium-plus text-ink tracking-[-0.32px] leading-[1.2]">
                  Try a practice shop
                </p>
                <p className="text-caption text-muted tracking-[-0.2px] leading-[1.35]">
                  Your shop, with products ready. Try every feature.
                </p>
              </div>
              <img alt="" src={A.arrowRight} className="size-[20px] shrink-0" />
            </button>

            {/* Learn in 1 minute group */}
            <div className="flex flex-col gap-[6px] w-full">
              <div className="flex items-center justify-between text-secondary">
                <span className="font-medium text-body-medium tracking-[-0.28px]">Learn in 1 minute</span>
                <span className="font-medium text-caption-plus">
                  {learn.completedIds.length} of {LEARN_VIDEOS.length} done
                </span>
              </div>
              <button
                type="button"
                onClick={() => patchSettings(p => ({ ...p, learn: { ...p.learn, hubOpen: true } }))}
                className="bg-surface border border-default hover:border-brand/45 rounded-[15px] px-[16px] py-[12px] flex items-center gap-[12px] w-full text-left cursor-pointer transition-colors"
              >
                <div className="flex flex-1 items-center gap-[8px] min-w-0">
                  <img alt="" src={A.playCircle} className="size-[24px] shrink-0" />
                  <div className="flex flex-1 flex-col gap-[2px] min-w-0">
                    <p className="font-medium text-body-medium-plus text-ink tracking-[-0.32px] leading-[1.2]">
                      Watch how Sell works
                    </p>
                    <p className="text-caption text-muted tracking-[-0.2px] leading-[1.1]">
                      6 short videos · English or Hindi
                    </p>
                  </div>
                </div>
                <img alt="" src={A.arrowRight} className="size-[20px] shrink-0" />
              </button>
            </div>
          </div>

          {/* Right Fluid Content Area */}
          <div className="flex-1 min-w-0 h-full overflow-y-auto slim-scrollbar edge-bar pb-[24px]">
            {tab === 'store-info' && <StoreInfoTab onToast={setToast} />}
            {tab === 'team' && <TeamTab onToast={setToast} />}
            {tab === 'payments' && <PaymentsTab onToast={setToast} />}
            {tab === 'settings' && <SettingsPrefsTab onToast={setToast} />}
          </div>
        </div>
      </main>

      <LearnLayers />

      {demoOpen && (
        <StagePortal>
          <DemoShopModal onClose={() => setDemoOpen(false)}
            onDone={() => { setDemoOpen(false); setToast({ title: 'Practice shop activated', detail: 'Try every feature with sample products' }) }} />
        </StagePortal>
      )}
      {toast && (
        <StagePortal>
          <Toast
            key={toast.title + (toast.detail ?? '')}
            title={toast.title}
            detail={toast.detail}
            onClose={() => setToast(null)}
          />
        </StagePortal>
      )}
    </Stage>
  )
}

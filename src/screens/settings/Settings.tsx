// Store Profile & Settings hub (Figma 3465:62431 — screens 15 through 18h2).
// Houses left Store Profile nav rail (Store info, Team, Payments, Plan & billing, Settings, Practice shop, Learn in 1 minute),
// active tab content, SellPremiumModal, EditProfileModal, and LearnTutorials overview + Reel player.
import { useEffect, useState } from 'react'
import { Stage, StagePortal, useNav } from '../../nav'
import Sidebar from '../../components/Sidebar'
import TopBar from '../../components/TopBar'
import SellPremiumModal from '../../components/SellPremiumModal'
import { useActiveStore } from '../../components/StoreSwitcherModal'
import Toast from '../../components/ui/Toast'
import StoreInfoTab from './StoreInfoTab'
import TeamTab from './TeamTab'
import PaymentsTab from './PaymentsTab'
import SettingsPrefsTab from './SettingsPrefsTab'
import { LEARN_VIDEOS, LearnOverviewModal, LearnReelPlayer } from './LearnTutorialsModal'
import { openSettingsAt, patchSettings, setSettingsTab, useSettingsState, type SettingsTab } from './settingsState'

const A = {
  storeFallback: '/figma/st-38e7c7e752a6afad.png',
  storeInfo: '/figma/st-d7b003a426d0a2b6.svg',
  storeInfoActive: '/figma/st-95d4ceb76d47103c.svg',
  team: '/figma/st-7d1495eb9dd998cb.svg',
  teamActive: '/figma/st-8e66eeb7d4fa1fc8.svg',
  payments: '/figma/st-c9c9a9e86154dfaa.svg',
  paymentsActive: '/figma/st-05339f20e8d9f939.svg',
  crown: '/figma/st-e6a71ab5f0cf6f02.svg',
  settings: '/figma/st-86864840c06b45a4.svg',
  practiceShop: '/figma/st-0298f508b44effcc.svg',
  playCircle: '/figma/st-e85c31acefac18ab.svg',
  arrowRight: '/figma/st-8d46db565dbc9104.svg',
}

export default function Settings() {
  const { route } = useNav()
  const store = useActiveStore()
  const { tab, practiceShop, learn } = useSettingsState()
  const [plansOpen, setPlansOpen] = useState(false)
  const [toast, setToast] = useState<{ title: string; detail?: string } | null>(null)

  useEffect(() => {
    if (route === 'help') {
      openSettingsAt('settings', 'help-support')
    }
  }, [route])

  const navItems: { key: SettingsTab; label: string; icon: string; activeIcon?: string }[] = [
    { key: 'store-info', label: 'Store info', icon: A.storeInfo, activeIcon: A.storeInfoActive },
    { key: 'team', label: 'Team', icon: A.team, activeIcon: A.teamActive },
    { key: 'payments', label: 'Payments', icon: A.payments, activeIcon: A.paymentsActive },
    { key: 'settings', label: 'Settings', icon: A.settings },
  ]

  return (
    <Stage>
      <Sidebar />
      <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[12px] overflow-hidden">
        <TopBar title="Store Profile" subtitle="Account, store, payments and settings" />

        {practiceShop && (
          <div className="bg-[#efeefc] border border-[#261f8e]/25 rounded-[14px] px-[14px] py-[8px] flex items-center justify-between gap-[12px] shrink-0">
            <p className="text-[13px] text-[#261f8e] font-medium">
              Practice shop mode is on — sample products, bills, and orders are active so you can safely test every feature.
            </p>
            <button
              type="button"
              onClick={() => {
                patchSettings(p => ({ ...p, practiceShop: false }))
                setToast({ title: 'Returned to live shop', detail: store.name })
              }}
              className="text-[12px] font-semibold text-[#261f8e] bg-white rounded-[999px] px-[12px] py-[4px] border border-[#261f8e]/25 cursor-pointer shrink-0"
            >
              Exit practice
            </button>
          </div>
        )}

        <div className="flex gap-[20px] items-start flex-1 min-h-0">
          {/* Left Navigation Column (264px matching Figma 5356:*) */}
          <div className="flex flex-col gap-[16px] w-[264px] shrink-0 overflow-y-auto no-scrollbar max-h-full pb-[16px]">
            <div className="bg-white border border-[#e4e4e4] rounded-[15px] p-[12px] flex flex-col gap-[4px] w-full">
              <button
                type="button"
                onClick={() => setSettingsTab('store-info')}
                className="flex items-center gap-[8px] px-[4px] pb-[4px] w-full text-left cursor-pointer"
              >
                <img
                  alt={store.name}
                  src={store.avatar ?? A.storeFallback}
                  className="size-[44px] rounded-[30px] object-cover shrink-0 border border-[#ecebf6]"
                />
                <div className="flex flex-1 flex-col gap-[3px] min-w-0">
                  <p className="font-medium text-[10px] text-[#261f8e] tracking-[-0.3px] leading-[normal]">
                    Current store
                  </p>
                  <p className="font-semibold text-[20px] text-black tracking-[-0.4px] leading-[normal] truncate">
                    {store.name}
                  </p>
                  <p className="font-normal text-[12px] text-[#8a8989] tracking-[-0.24px] leading-[1.2] truncate">
                    {store.location}
                    {store.hasBuy ? ' · BUY Catalogue' : ''}
                  </p>
                </div>
              </button>

              <div className="h-[8px]" />
              <div className="h-px w-full bg-[#e4e4e4]" />
              <div className="h-[4px]" />

              {navItems.slice(0, 3).map(it => {
                const active = tab === it.key
                return (
                  <button
                    key={it.key}
                    type="button"
                    onClick={() => setSettingsTab(it.key)}
                    className={`flex items-center gap-[10px] px-[12px] py-[10px] rounded-[12px] w-full text-left cursor-pointer transition-colors ${
                      active ? 'bg-[#211b7e0f]' : 'hover:bg-[#f6f6fb]'
                    }`}
                  >
                    <img alt="" src={active && it.activeIcon ? it.activeIcon : it.icon} className="size-[20px] shrink-0" />
                    <span className={`text-[14px] ${active ? 'font-medium text-[#261f8e]' : 'font-normal text-[#404040]'}`}>
                      {it.label}
                    </span>
                  </button>
                )
              })}

              {/* Plan & billing opens SellPremiumModal */}
              <button
                type="button"
                onClick={() => setPlansOpen(true)}
                className="flex items-center gap-[10px] px-[12px] py-[10px] rounded-[12px] w-full text-left cursor-pointer hover:bg-[#f6f6fb] transition-colors"
              >
                <img alt="" src={A.crown} className="size-[20px] shrink-0" />
                <span className="font-normal text-[14px] text-[#404040]">Plan &amp; billing</span>
              </button>

              {/* Settings nav */}
              {(() => {
                const active = tab === 'settings'
                return (
                  <button
                    type="button"
                    onClick={() => setSettingsTab('settings')}
                    className={`flex items-center gap-[10px] px-[12px] py-[10px] rounded-[12px] w-full text-left cursor-pointer transition-colors ${
                      active ? 'bg-[#211b7e0f]' : 'hover:bg-[#f6f6fb]'
                    }`}
                  >
                    <img alt="" src={A.settings} className="size-[20px] shrink-0" />
                    <span className={`text-[14px] ${active ? 'font-medium text-[#261f8e]' : 'font-normal text-[#404040]'}`}>
                      Settings
                    </span>
                  </button>
                )
              })()}
            </div>

            {/* Try a practice shop card */}
            <button
              type="button"
              onClick={() => {
                const next = !practiceShop
                patchSettings(p => ({ ...p, practiceShop: next }))
                setToast({
                  title: next ? 'Practice shop activated' : 'Back to live shop',
                  detail: next ? 'Try every feature with sample products' : store.name,
                })
              }}
              className={`bg-white border rounded-[15px] px-[16px] py-[8px] flex items-center gap-[12px] w-full text-left cursor-pointer transition-colors ${
                practiceShop ? 'border-[#261f8e] bg-[#fafaff]' : 'border-[#e4e4e4] hover:border-[#b8b8c4]'
              }`}
            >
              <div className="h-[48px] w-[43px] flex items-center justify-center shrink-0">
                <img alt="" src={A.practiceShop} className="w-[38px] h-[34px]" />
              </div>
              <div className="flex flex-1 flex-col gap-[2px] min-w-0">
                <p className="font-medium text-[15px] text-black tracking-[-0.32px] leading-[1.2]">
                  Try a practice shop
                </p>
                <p className="text-[10px] text-[#8a8989] tracking-[-0.2px] leading-[1.35]">
                  Your shop, with products ready. Try every feature.
                </p>
              </div>
              <img alt="" src={A.arrowRight} className="size-[20px] shrink-0" />
            </button>

            {/* Learn in 1 minute group */}
            <div className="flex flex-col gap-[6px] w-full">
              <div className="flex items-center justify-between text-[#646464]">
                <span className="font-medium text-[14px] tracking-[-0.28px]">Learn in 1 minute</span>
                <span className="font-medium text-[11px]">
                  {learn.completedIds.length} of {LEARN_VIDEOS.length} done
                </span>
              </div>
              <button
                type="button"
                onClick={() => patchSettings(p => ({ ...p, learn: { ...p.learn, hubOpen: true } }))}
                className="bg-white border border-[#e4e4e4] hover:border-[#261f8e]/45 rounded-[15px] px-[16px] py-[12px] flex items-center gap-[12px] w-full text-left cursor-pointer transition-colors"
              >
                <div className="flex flex-1 items-center gap-[8px] min-w-0">
                  <img alt="" src={A.playCircle} className="size-[24px] shrink-0" />
                  <div className="flex flex-1 flex-col gap-[2px] min-w-0">
                    <p className="font-medium text-[15px] text-black tracking-[-0.32px] leading-[1.2]">
                      Watch how Sell works
                    </p>
                    <p className="text-[10px] text-[#8a8989] tracking-[-0.2px] leading-[1.1]">
                      6 short videos · English or Hindi
                    </p>
                  </div>
                </div>
                <img alt="" src={A.arrowRight} className="size-[20px] shrink-0" />
              </button>
            </div>
          </div>

          {/* Right Fluid Content Area */}
          <div className="flex-1 min-w-0 h-full overflow-y-auto no-scrollbar pb-[24px]">
            {tab === 'store-info' && <StoreInfoTab onToast={setToast} />}
            {tab === 'team' && <TeamTab onToast={setToast} />}
            {tab === 'payments' && <PaymentsTab onToast={setToast} />}
            {tab === 'settings' && <SettingsPrefsTab onToast={setToast} />}
          </div>
        </div>
      </main>

      {plansOpen && (
        <StagePortal>
          <SellPremiumModal
            onClose={() => setPlansOpen(false)}
            onContinue={({ plan, billing }) => {
              const price = billing === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice
              const unit = billing === 'monthly' ? 'month' : 'year'
              setToast({
                title: `Sell ${plan.name} selected`,
                detail: `${price}/${unit}${billing === 'yearly' ? ' + 1 extra month free' : ''} · ready for checkout`,
              })
            }}
          />
        </StagePortal>
      )}

      {learn.hubOpen && (
        <StagePortal>
          <LearnOverviewModal
            onClose={() => patchSettings(p => ({ ...p, learn: { ...p.learn, hubOpen: false } }))}
            onPlayVideo={index =>
              patchSettings(p => ({
                ...p,
                learn: { ...p.learn, hubOpen: false, playerOpen: true, activeVideoIndex: index },
              }))
            }
          />
        </StagePortal>
      )}

      {learn.playerOpen && (
        <StagePortal>
          <LearnReelPlayer
            onClose={() => patchSettings(p => ({ ...p, learn: { ...p.learn, playerOpen: false } }))}
          />
        </StagePortal>
      )}

      {toast && (
        <StagePortal>
          <Toast
            key={toast.title + (toast.detail ?? '')}
            title={toast.title}
            detail={toast.detail}
            onClose={() => setToast(null)}
            className="absolute bottom-[24px] left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] z-[60]"
          />
        </StagePortal>
      )}
    </Stage>
  )
}

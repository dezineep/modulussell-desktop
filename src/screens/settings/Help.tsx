// 18d · Help & support (Figma 3728:81958): its own full page, without the side menus. Back returns to the page it was opened from.
import { useState } from 'react'
import { Stage, StagePortal, useNav } from '../../nav'
import TopBar from '../../components/TopBar'
import DottedLine from '../../components/ui/DottedLine'
import Expand from '../../components/ui/Expand'
import Toast from '../../components/ui/Toast'
import { openWhatsapp } from '../../components/whatsapp'
import { LEARN_VIDEOS, LearnLayers } from './LearnTutorialsModal'
import { HubRow } from './SettingsPrefsTab'
import { helpFrom, patchSettings, useSettingsState } from './settingsState'

const A = {
  chevronDownFaq: '/figma/st-83fca889cad23deb.svg',
  playTile: '/figma/st-c23c5c013e862deb.svg',
  whatsapp: '/figma/st-8f22751092ffe79c.svg',
  mail: '/figma/st-d264d4334a2a4574.svg',
}
const PHONE = '+91 73560 01171'
const EMAIL = 'support@modulusseventeen.com'

const FAQS = [
  {
    q: 'Can I add more people to manage my store?',
    a: 'Yes. Go to Store Profile → Team and add owners, managers, employees or delivery partners. Each role only sees what it needs.',
  },
  {
    q: 'Is there a web version of Sell?',
    a: 'Yes. You can sign in from any desktop browser using the same mobile number and all store inventory, bills, and BUY orders stay in sync.',
  },
  {
    q: 'Can I use Sell for more than one store?',
    a: 'Yes. Open Switch store in the sidebar to switch between multiple shops or add a new store location anytime.',
  },
  {
    q: 'What expenses can I track?',
    a: 'Rent, electricity, staff salaries, packaging supplies, delivery fees, and purchase invoices can all be recorded by category.',
  },
  {
    q: 'Can I record both cash and online sales?',
    a: 'Yes. Every order records Cash, UPI QR, Card, or split payment so your daily summary matches both drawer cash and bank settlements.',
  },
]

export default function Help() {
  const { go } = useNav()
  const { learn } = useSettingsState()
  const [openIdx, setOpenIdx] = useState(0)
  const [toast, setToast] = useState<{ title: string; detail?: string } | null>(null)
  const copyEmail = () => {
    navigator.clipboard?.writeText(EMAIL).then(() => setToast({ title: 'Support email copied', detail: EMAIL }), () => setToast({ title: 'Couldn’t copy the email', detail: EMAIL }))
  }

  return (
    <Stage>
      <main className="absolute inset-[24px] flex flex-col gap-[16px]">
        <TopBar title="Help & support" subtitle="Quick guides, FAQs and contact" onBack={() => go(helpFrom())} backOnEsc />
        <div className="flex min-h-0 w-full flex-1 flex-col gap-[24px] overflow-y-auto slim-scrollbar edge-bar">
      {/* Top 3 inline video guide cards */}
      <div className="flex flex-col gap-[8px] w-full">
        <div className="flex items-center justify-between w-full">
          <p className="font-medium text-body-medium text-secondary">Learn in 1 minute</p>
          <button
            type="button"
            onClick={() => patchSettings(p => ({ ...p, learn: { ...p.learn, hubOpen: true } }))}
            className="text-body-small font-medium text-brand hover:underline cursor-pointer"
          >
            See all 6 videos →
          </button>
        </div>

        <div className="grid grid-cols-3 gap-[8px] w-full">
          {LEARN_VIDEOS.slice(0, 3).map((v, i) => (
            <div
              key={v.id}
              className="bg-surface border border-brand/8 rounded-[20px] p-[8px] flex items-center gap-[16px]"
            >
              <button
                type="button"
                onClick={() =>
                  patchSettings(p => ({ ...p, learn: { ...p.learn, activeVideoIndex: i, playerOpen: true } }))
                }
                className="relative w-[60px] h-[80px] rounded-[12px] overflow-hidden border border-brand/8 shrink-0 cursor-pointer group"
              >
                <img alt="" src={v.thumb} className="size-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-b from-brand/5 to-brand/35" />
                <img
                  alt="Play"
                  src={A.playTile}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-[28px] group-hover:scale-110 transition-transform"
                />
                <span className="absolute right-[4px] bottom-[4px] bg-slate-970/60 text-inverse text-micro font-medium px-[4px] py-px rounded-[999px]">
                  {v.durationLabel}
                </span>
              </button>

              <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                <p className="font-semibold text-body-medium text-neutral-930 truncate">
                  {learn.lang === 'hi' ? v.titleHi : v.titleEn}
                </p>
                <p className="text-body-small text-muted">{v.stepsEn.length} steps</p>
                <div className="border border-brand/10 flex items-center p-[3px] rounded-[999px] self-start">
                  <button
                    type="button"
                    onClick={() => patchSettings(p => ({ ...p, learn: { ...p.learn, lang: 'en' } }))}
                    className={`h-[24px] px-[10px] rounded-[999px] text-body-small font-medium cursor-pointer ${
                      learn.lang === 'en' ? 'bg-brand/8 text-brand' : 'text-muted'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => patchSettings(p => ({ ...p, learn: { ...p.learn, lang: 'hi' } }))}
                    className={`h-[24px] px-[10px] rounded-[999px] text-body-small font-medium cursor-pointer ${
                      learn.lang === 'hi' ? 'bg-brand/8 text-brand' : 'text-muted'
                    }`}
                  >
                    हिंदी
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom 2 columns: Common questions + Contact us */}
      <div className="flex gap-[24px] items-start w-full">
        <div className="flex flex-col gap-[8px] min-w-0 flex-1">
          <p className="font-medium text-body-medium text-secondary">Common questions</p>
          <div className="bg-surface border border-default rounded-[16px] px-[16px] py-[4px] flex flex-col">
            {FAQS.map((item, idx) => {
              const open = openIdx === idx
              return (
                <div key={item.q}>
                  {idx > 0 && <DottedLine />}
                  <button
                    type="button"
                    onClick={() => setOpenIdx(open ? -1 : idx)}
                    aria-expanded={open}
                    className="flex flex-col py-[16px] w-full text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-[12px] w-full">
                      <span className="flex-1 font-medium text-body-medium-plus text-ink">{item.q}</span>
                      <img
                        alt=""
                        src={A.chevronDownFaq}
                        className={`size-[20px] shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                      />
                    </div>
                  </button>
                  <Expand open={open}><p className="pb-[16px] text-body-small-plus text-secondary leading-[19px]">{item.a}</p></Expand>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-[24px] min-w-0">
          <div className="flex flex-col gap-[8px]">
            <p className="font-medium text-body-medium text-secondary">Contact us</p>
            <div className="bg-surface border border-default rounded-[16px] px-[16px] py-[4px] flex flex-col">
              <HubRow
                icon={A.whatsapp}
                title="WhatsApp us"
                sub={PHONE}
                onClick={() => openWhatsapp(PHONE)}
              />
              <DottedLine />
              <HubRow
                icon={A.mail}
                title="Email us"
                sub={EMAIL}
                onClick={copyEmail}
              />
            </div>
          </div>
          <p className="text-caption-plus text-muted text-center">SELL v4.2.0 · Modulus Seventeen</p>
        </div>
      </div>
        </div>
      </main>
      <LearnLayers />
      {toast && (
        <StagePortal>
          <Toast key={toast.title} title={toast.title} detail={toast.detail} onClose={() => setToast(null)} />
        </StagePortal>
      )}
    </Stage>
  )
}

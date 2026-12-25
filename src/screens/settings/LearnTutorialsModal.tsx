// 18h · Modal · Learn in 1 minute (5404:124514) & 18h2 · Learn · Reel player (5404:124607).
// Interactive 6-video reel walkthrough in English & Hindi with live step playback, Previous/Next ↑↓ keys,
// completion tracking ("N of 6 done"), and "Try it" navigation directly into the relevant Sell workflow.
import { useEffect, useState } from 'react'
import { FrameBox, StagePortal, useNav, type Route } from '../../nav'
import CloseButton from '../../components/ui/CloseButton'
import Overlay from '../../components/ui/Overlay'
import { patchSettings, useSettingsState } from './settingsState'

const A = {
  playTile: '/figma/st-51153f530903d7fc.svg',
  playBtn: '/figma/st-c23c5c013e862deb.svg',
  playCircle: '/figma/st-e85c31acefac18ab.svg',
  pauseCircle: '/figma/st-3fc5a4d9f4a2a066.svg',
  checkCircle: '/figma/st-0d1c66107c21125a.svg',
  arrowUpRight: '/figma/st-a354865c016f7a8e.svg',
  arrowDown: '/figma/st-50e4ad08373ec7f9.svg',
  closeIcon: '/icons/close-pill.svg',
  thumbBill: '/figma/st-02896554257636ea.png',
  thumbBarcode: '/figma/st-e43106bcd309e91c.png',
  thumbExpense: '/figma/st-66bc600102b0e7da.png',
}

type LearnVideo = {
  id: string
  index: number
  titleEn: string
  titleHi: string
  summaryEn: string
  summaryHi: string
  durationSec: number
  durationLabel: string
  route: Route
  stepsEn: string[]
  stepsHi: string[]
  thumb?: string
  accent: string
}

export const LEARN_VIDEOS: LearnVideo[] = [
  {
    id: 'v1',
    index: 1,
    titleEn: 'How to bill a customer',
    titleHi: 'ग्राहक का बिल कैसे बनाएं',
    summaryEn: '4 steps · Pick items, add customer, take payment, print bill',
    summaryHi: '4 चरण · आइटम चुनें, ग्राहक जोड़ें, पेमेंट लें, बिल प्रिंट करें',
    durationSec: 45,
    durationLabel: '0:45',
    route: 'newbill',
    stepsEn: ['Pick items or scan', 'Add customer', 'Take payment', 'Print or share bill'],
    stepsHi: ['आइटम चुनें या स्कैन करें', 'ग्राहक जोड़ें', 'पेमेंट लें', 'बिल प्रिंट या शेयर करें'],
    thumb: A.thumbBill,
    accent: '#261f8e',
  },
  {
    id: 'v2',
    index: 2,
    titleEn: 'Print barcode labels',
    titleHi: 'बारकोड लेबल प्रिंट करें',
    summaryEn: '3 steps · Pick products, choose sticker size, print labels',
    summaryHi: '3 चरण · प्रोडक्ट चुनें, स्टिकर साइज चुनें, लेबल प्रिंट करें',
    durationSec: 40,
    durationLabel: '0:40',
    route: 'products',
    stepsEn: ['Select products or variants', 'Pick label size & count', 'Print on sticker roll'],
    stepsHi: ['प्रोडक्ट या वेरिएंट चुनें', 'लेबल साइज व गिनती चुनें', 'स्टिकर रोल पर प्रिंट करें'],
    thumb: A.thumbBarcode,
    accent: '#3b2ea6',
  },
  {
    id: 'v3',
    index: 3,
    titleEn: 'Record a shop expense',
    titleHi: 'दुकान का खर्च दर्ज करें',
    summaryEn: '3 steps · Open Expenses, enter amount & category, save',
    summaryHi: '3 चरण · खर्च खोलें, राशि और श्रेणी डालें, सेव करें',
    durationSec: 35,
    durationLabel: '0:35',
    route: 'expenses',
    stepsEn: ['Open Expenses tab', 'Pick rent, electricity or stock', 'Save & see daily profit'],
    stepsHi: ['खर्च टैब खोलें', 'किराया, बिजली या स्टॉक चुनें', 'सेव करें और मुनाफा देखें'],
    thumb: A.thumbExpense,
    accent: '#1f6a8e',
  },
  {
    id: 'v4',
    index: 4,
    titleEn: 'Add a product',
    titleHi: 'नया प्रोडक्ट जोड़ें',
    summaryEn: '4 steps · Name & price, category, stock & variants, save',
    summaryHi: '4 चरण · नाम और दाम, श्रेणी, स्टॉक व वेरिएंट, सेव करें',
    durationSec: 50,
    durationLabel: '0:50',
    route: 'products',
    stepsEn: ['Enter product name & price', 'Choose category & GST', 'Add variants or stock', 'Save or feature on BUY'],
    stepsHi: ['नाम और दाम डालें', 'श्रेणी और जीएसटी चुनें', 'वेरिएंट या स्टॉक जोड़ें', 'सेव करें या BUY पर दिखाएं'],
    accent: '#261f8e',
  },
  {
    id: 'v5',
    index: 5,
    titleEn: 'Open your BUY store',
    titleHi: 'अपना BUY ऑनलाइन स्टोर शुरू करें',
    summaryEn: '5 steps · Add logo, choose store link, turn on deliveries, share',
    summaryHi: '5 चरण · लोगो डालें, स्टोर लिंक चुनें, डिलीवरी चालू करें, शेयर करें',
    durationSec: 55,
    durationLabel: '0:55',
    route: 'buystore',
    stepsEn: ['Upload shop logo & banner', 'Claim your store web link', 'Set delivery zones', 'Feature top items', 'Share link on WhatsApp'],
    stepsHi: ['दुकान का लोगो और बैनर लगाएं', 'स्टोर वेब लिंक चुनें', 'डिलीवरी ज़ोन सेट करें', 'मुख्य आइटम चुनें', 'व्हाट्सऐप पर लिंक शेयर करें'],
    accent: 'var(--color-buy)',
  },
  {
    id: 'v6',
    index: 6,
    titleEn: 'Take a UPI payment',
    titleHi: 'UPI पेमेंट कैसे लें',
    summaryEn: '3 steps · Select UPI at checkout, show QR, confirm & settle',
    summaryHi: '3 चरण · चेकआउट पर UPI चुनें, QR दिखाएं, कन्फर्म करें',
    durationSec: 30,
    durationLabel: '0:30',
    route: 'newbill',
    stepsEn: ['Tap UPI at checkout', 'Customer scans dynamic QR', 'Instant bank confirmation'],
    stepsHi: ['चेकआउट में UPI चुनें', 'ग्राहक डायनामिक QR स्कैन करें', 'तुरंत बैंक कन्फर्मेशन पाएं'],
    accent: '#157347',
  },
]

function LearnOverviewModal({
  onClose,
  onPlayVideo,
}: {
  onClose: () => void
  onPlayVideo: (index: number) => void
}) {
  const { learn } = useSettingsState()
  const isHi = learn.lang === 'hi'

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <Overlay onClick={onClose} />
      <FrameBox className="flex items-center justify-center">
        <div className="relative z-10 w-[960px] bg-surface rounded-[28px] p-[24px] flex flex-col gap-[24px] shadow-[0_24px_60px_--alpha(var(--color-black)/22%)] pop-in">
        <div className="flex items-center gap-[8px] w-full">
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <h2 className="font-medium text-heading-h2 text-ink leading-[1.1]">
              {isHi ? '1 मिनट में सीखें' : 'Learn in 1 minute'}
            </h2>
            <p className="font-normal text-body-small text-tertiary">
              {isHi ? '6 छोटे वीडियो · रील्स की तरह स्क्रॉल करें' : '6 short videos · scroll through them like reels'}
            </p>
          </div>
          <LangPill
            lang={learn.lang}
            onChange={lang => patchSettings(p => ({ ...p, learn: { ...p.learn, lang } }))}
            variant="light"
          />
          <CloseButton onClick={onClose} />
        </div>

        <div className="flex flex-col gap-[8px] w-full">
          <div className="flex items-center justify-between text-body-small">
            <span className="font-medium text-primary">{isHi ? 'आपकी प्रगति' : 'Your progress'}</span>
            <span className="font-medium text-brand">
              {learn.completedIds.length} of {LEARN_VIDEOS.length} done
            </span>
          </div>
          <div className="grid grid-cols-6 gap-[4px] h-[6px] w-full">
            {LEARN_VIDEOS.map(v => {
              const done = learn.completedIds.includes(v.id)
              return (
                <div
                  key={v.id}
                  className={`rounded-[999px] h-[6px] transition-colors ${done ? 'bg-success-420' : 'bg-brand-soft'}`}
                />
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-6 gap-[16px] w-full">
          {LEARN_VIDEOS.map((v, idx) => {
            const done = learn.completedIds.includes(v.id)
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => onPlayVideo(idx)}
                className="group flex flex-col gap-[10px] items-start text-left cursor-pointer"
              >
                <div className="border border-default group-hover:border-brand rounded-[14px] h-[244px] w-full relative overflow-hidden transition-colors">
                  <ReelMockupPreview video={v} isHi={isHi} compact />
                  <div className="absolute inset-0 bg-gradient-to-b from-primary-930/0 to-primary-930/80" />
                  <img
                    alt="Play"
                    src={A.playTile}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-[36px] transition-transform group-hover:scale-110"
                  />
                  {done && (
                    <span className="absolute top-[8px] right-[8px] bg-success-420 text-inverse text-caption font-semibold px-[7px] py-[2px] rounded-[999px]">
                      Done
                    </span>
                  )}
                  <span className="absolute left-[10px] bottom-[8px] font-semibold text-caption-plus text-inverse">
                    {v.index}
                  </span>
                  <span className="absolute right-[8px] bottom-[6px] bg-black/60 text-inverse text-caption-plus font-medium px-[6px] py-[2px] rounded-[6px]">
                    {v.durationLabel}
                  </span>
                </div>
                <p className="font-medium text-body-medium text-primary leading-[1.3] group-hover:text-brand">
                  {isHi ? v.titleHi : v.titleEn}
                </p>
                <p className="text-body-small text-slate-500">{v.stepsEn.length} steps</p>
              </button>
            )
          })}
        </div>

        <div className="h-px w-full bg-neutral-200" />
        <div className="flex items-center justify-between">
          <p className="text-body-small text-slate-500">
            Videos play one after another · scroll or press ↓ for the next one
          </p>
          <button
            type="button"
            onClick={() => onPlayVideo(0)}
            className="press bg-brand hover:bg-primary-730 text-inverse rounded-[999px] h-[38px] px-[20px] flex items-center gap-[8px] font-medium text-body-medium cursor-pointer"
          >
            <img alt="" src={A.playBtn} className="size-[18px] brightness-0 invert" />
            Play all
          </button>
        </div>
        </div>
      </FrameBox>
    </>
  )
}

function LearnReelPlayer({ onClose }: { onClose: () => void }) {
  const { go } = useNav()
  const { learn } = useSettingsState()
  const [playing, setPlaying] = useState(true)
  const [stepIdx, setStepIdx] = useState(0)
  const [progressSec, setProgressSec] = useState(4)

  const active = LEARN_VIDEOS[learn.activeVideoIndex] ?? LEARN_VIDEOS[0]
  const next = LEARN_VIDEOS[(learn.activeVideoIndex + 1) % LEARN_VIDEOS.length]
  const isHi = learn.lang === 'hi'
  const isDone = learn.completedIds.includes(active.id)
  const steps = isHi ? active.stepsHi : active.stepsEn

  const selectVideo = (idx: number) => {
    const safe = ((idx % LEARN_VIDEOS.length) + LEARN_VIDEOS.length) % LEARN_VIDEOS.length
    patchSettings(p => ({ ...p, learn: { ...p.learn, activeVideoIndex: safe } }))
    setStepIdx(0)
    setProgressSec(0)
    setPlaying(true)
  }

  const toggleDone = (id = active.id) => {
    patchSettings(p => {
      const has = p.learn.completedIds.includes(id)
      return {
        ...p,
        learn: {
          ...p.learn,
          completedIds: has
            ? p.learn.completedIds.filter(x => x !== id)
            : [...p.learn.completedIds, id],
        },
      }
    })
  }

  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => {
      setProgressSec(prev => {
        const nextSec = prev + 1
        if (nextSec >= active.durationSec) {
          if (!learn.completedIds.includes(active.id)) {
            patchSettings(p => ({
              ...p,
              learn: { ...p.learn, completedIds: [...p.learn.completedIds, active.id] },
            }))
          }
          selectVideo(learn.activeVideoIndex + 1)
          return 0
        }
        const computedStep = Math.min(steps.length - 1, Math.floor((nextSec / active.durationSec) * steps.length))
        setStepIdx(computedStep)
        return nextSec
      })
    }, 350)
    return () => clearInterval(t)
  }, [playing, active.id, active.durationSec, steps.length, learn.activeVideoIndex, learn.completedIds])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        selectVideo(learn.activeVideoIndex + 1)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        selectVideo(learn.activeVideoIndex - 1)
      } else if (e.key === ' ') {
        e.preventDefault()
        setPlaying(p => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const fmt = (sec: number) => `0:${String(Math.min(59, Math.max(0, sec))).padStart(2, '0')}`
  const pct = Math.min(100, Math.round((progressSec / active.durationSec) * 100))

  return (
    <div role="dialog" aria-modal="true" aria-label="Learn in 1 minute" className="fixed inset-0 z-[60] bg-slate-950 flex items-center justify-center overflow-hidden">
      <div className="relative w-[1440px] h-full max-h-[1032px] flex items-center justify-center">
        {/* Top-left header */}
        <div className="absolute left-[32px] top-[28px] flex items-center gap-[12px] z-20">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close player"
            className="press bg-white/15 hover:bg-white/25 rounded-full size-[40px] flex items-center justify-center cursor-pointer transition-colors"
          >
            <img alt="" src={A.closeIcon} className="size-[18px] brightness-0 invert" />
          </button>
          <div>
            <p className="font-medium text-body-large text-inverse leading-[1.2]">Learn in 1 minute</p>
            <p data-kbd className="text-body-small text-inverse/60">Esc to close</p>
          </div>
        </div>

        {/* Center active reel + peek */}
        <div className="relative h-full flex flex-col items-center pt-[40px] gap-[20px]">
          <div className="w-[468px] h-[832px] max-h-[82vh] rounded-[20px] relative overflow-hidden shadow-[0_32px_90px_--alpha(var(--color-black)/60%)] bg-slate-910 shrink-0">
            <ReelMockupPreview video={active} isHi={isHi} stepIdx={stepIdx} />
            <div className="absolute inset-0 bg-gradient-to-b from-primary-930/15 via-transparent to-primary-930/90 pointer-events-none" />

            {/* Top video segments bar */}
            <div className="absolute top-[14px] inset-x-[16px] flex gap-[4px]">
              {LEARN_VIDEOS.map((v, i) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => selectVideo(i)}
                  className={`flex-1 h-[4px] rounded-[2px] cursor-pointer ${
                    i === learn.activeVideoIndex
                      ? 'bg-surface'
                      : learn.completedIds.includes(v.id)
                        ? 'bg-success-420'
                        : 'bg-white/35'
                  }`}
                />
              ))}
            </div>

            {/* Count + Language switcher */}
            <div className="absolute top-[30px] inset-x-[16px] flex items-center justify-between">
              <span className="bg-black/45 text-inverse font-medium text-body-small px-[10px] py-[5px] rounded-[999px]">
                {active.index} of {LEARN_VIDEOS.length}
              </span>
              <LangPill
                lang={learn.lang}
                onChange={lang => patchSettings(p => ({ ...p, learn: { ...p.learn, lang } }))}
                variant="dark"
              />
            </div>

            {/* Bottom caption & scrubber */}
            <div className="absolute inset-x-[20px] bottom-[20px] flex flex-col gap-[8px]">
              <h3 className="font-semibold text-heading-h2 text-inverse leading-[1.2]">
                {isHi ? active.titleHi : active.titleEn}
              </h3>
              <p className="text-body-small-plus text-inverse/80 leading-[1.35]">
                {isHi ? active.summaryHi : active.summaryEn}
              </p>
              <div className="flex items-center justify-between gap-[8px] mt-[2px]">
                <span className="bg-white/20 backdrop-blur text-inverse font-medium text-body-small px-[10px] py-[4px] rounded-[999px]">
                  Step {stepIdx + 1} of {steps.length} · {steps[stepIdx]}
                </span>
                <span className="font-medium text-caption-plus text-inverse/80 whitespace-nowrap">
                  {fmt(progressSec)} / {active.durationLabel}
                </span>
              </div>
              <div className="bg-white/30 h-[3px] w-full rounded-[2px] overflow-hidden mt-[2px]">
                <div className="bg-surface h-full transition-all duration-300" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>

          {/* Peek next reel */}
          <button
            type="button"
            onClick={() => selectVideo(learn.activeVideoIndex + 1)}
            className="w-[468px] h-[140px] rounded-[20px] overflow-hidden opacity-45 hover:opacity-75 transition-opacity relative cursor-pointer shrink-0"
          >
            <ReelMockupPreview video={next} isHi={isHi} compact />
          </button>
        </div>

        {/* Right reel actions (on dark backdrop beside card so icons/labels never clash with light slides) */}
        <div className="flex flex-col gap-[16px] items-center ml-[20px] shrink-0">
          <button
            type="button"
            onClick={() => setPlaying(p => !p)}
            className="flex flex-col items-center gap-[6px] cursor-pointer"
          >
            <span className="bg-slate-900 hover:bg-slate-850 border border-white/10 size-[46px] rounded-full flex items-center justify-center transition-colors">
              <img
                alt={playing ? 'Pause' : 'Play'}
                src={playing ? A.pauseCircle : A.playBtn}
                className="size-[22px] brightness-0 invert"
              />
            </span>
            <span className="text-caption-plus font-medium text-inverse whitespace-nowrap">{playing ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleDone()}
            className="flex flex-col items-center gap-[6px] cursor-pointer"
          >
            <span
              className={`border border-white/10 size-[46px] rounded-full flex items-center justify-center transition-colors ${
                isDone ? 'bg-success-420' : 'bg-slate-900 hover:bg-slate-850'
              }`}
            >
              <img alt="Mark done" src={A.checkCircle} className="size-[22px] brightness-0 invert" />
            </span>
            <span className="text-caption-plus font-medium text-inverse whitespace-nowrap">{isDone ? 'Done' : 'Mark done'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose()
              go(active.route)
            }}
            className="flex flex-col items-center gap-[6px] cursor-pointer"
          >
            <span className="bg-slate-900 hover:bg-slate-850 border border-white/10 size-[46px] rounded-full flex items-center justify-center transition-colors">
              <img alt="Try it" src={A.arrowUpRight} className="size-[22px] brightness-0 invert" />
            </span>
            <span className="text-caption-plus font-medium text-inverse whitespace-nowrap">Try it</span>
          </button>
        </div>

        {/* Scroll Up/Down buttons */}
        <div className="flex flex-col gap-[12px] ml-[18px] shrink-0">
          <button
            type="button"
            aria-label="Previous video"
            onClick={() => selectVideo(learn.activeVideoIndex - 1)}
            className="press bg-slate-900 hover:bg-slate-850 size-[48px] rounded-full flex items-center justify-center cursor-pointer transition-colors"
          >
            <img alt="" src={A.arrowDown} className="size-[22px] rotate-180 brightness-0 invert" />
          </button>
          <button
            type="button"
            aria-label="Next video"
            onClick={() => selectVideo(learn.activeVideoIndex + 1)}
            className="press bg-slate-900 hover:bg-slate-850 size-[48px] rounded-full flex items-center justify-center cursor-pointer transition-colors"
          >
            <img alt="" src={A.arrowDown} className="size-[22px] brightness-0 invert" />
          </button>
        </div>

        {/* Right playlist panel */}
        <div className="ml-[32px] bg-slate-920 border border-white/10 rounded-[20px] w-[408px] p-[16px] flex flex-col gap-[6px]">
          <div className="flex items-center justify-between px-[4px] py-[4px] mb-[4px]">
            <p className="font-medium text-body-large text-inverse">All videos</p>
            <p className="text-body-small text-inverse/60">
              {learn.completedIds.length} of {LEARN_VIDEOS.length} done
            </p>
          </div>
          {LEARN_VIDEOS.map((v, i) => {
            const on = i === learn.activeVideoIndex
            const done = learn.completedIds.includes(v.id)
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => selectVideo(i)}
                className={`flex items-center gap-[12px] p-[8px] rounded-[14px] text-left cursor-pointer transition-colors ${
                  on ? 'bg-white/12' : 'hover:bg-white/6'
                }`}
              >
                <div className="w-[54px] h-[96px] rounded-[10px] overflow-hidden relative shrink-0 border border-white/15">
                  <ReelMockupPreview video={v} isHi={isHi} compact />
                  {on && (
                    <div className="absolute inset-0 bg-brand/70 flex items-center justify-center">
                      <span className="text-caption font-semibold text-inverse">Playing</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                  <p className="font-medium text-body-medium-plus text-inverse truncate">
                    {isHi ? v.titleHi : v.titleEn}
                  </p>
                  <p className="text-body-small text-inverse/60">
                    {v.stepsEn.length} steps · {v.durationLabel}
                  </p>
                </div>
                {done ? (
                  <span className="text-success-420 text-body-small font-semibold px-[6px]">✓</span>
                ) : (
                  <span className="text-body-small text-inverse/50 px-[6px]">{v.index}</span>
                )}
              </button>
            )
          })}
          <p className="text-body-small text-inverse/50 px-[4px] pt-[8px]">
            Scroll, swipe or press ↑ ↓ to move between videos
          </p>
        </div>
      </div>
    </div>
  )
}

function ReelMockupPreview({
  video,
  isHi,
  stepIdx = 0,
  compact = false,
}: {
  video: LearnVideo
  isHi: boolean
  stepIdx?: number
  compact?: boolean
}) {
  if (video.thumb) {
    return (
      <img
        alt={isHi ? video.titleHi : video.titleEn}
        src={video.thumb}
        className="w-full h-full object-cover"
      />
    )
  }
  const steps = isHi ? video.stepsHi : video.stepsEn
  return (
    <div className="w-full h-full bg-surface flex flex-col justify-between p-[16px] text-primary">
      <div className="flex items-center justify-between">
        <span className="text-caption font-semibold text-slate-500">9:41</span>
        <span
          className="text-caption font-semibold px-[8px] py-[2px] rounded-full text-inverse"
          style={{ background: video.accent }}
        >
          SELL
        </span>
      </div>
      <div className="flex flex-col gap-[8px] my-auto">
        {steps.slice(0, compact ? 3 : steps.length).map((s, idx) => {
          const active = !compact && idx === stepIdx
          return (
            <div
              key={s}
              className={`rounded-[12px] px-[12px] py-[10px] border transition-all ${
                active ? 'border-brand bg-brand-subtle scale-[1.02]' : 'border-default bg-neutral-25'
              }`}
            >
              <p className={`font-medium ${compact ? 'text-micro' : 'text-body-small-plus'} text-primary`}>
                {idx + 1}. {s}
              </p>
            </div>
          )
        })}
      </div>
      <div
        className="rounded-[999px] h-[30px] flex items-center justify-center text-inverse font-medium text-caption-plus"
        style={{ background: video.accent }}
      >
        {isHi ? video.titleHi : video.titleEn}
      </div>
    </div>
  )
}

function LangPill({
  lang,
  onChange,
  variant,
}: {
  lang: 'en' | 'hi'
  onChange: (l: 'en' | 'hi') => void
  variant: 'light' | 'dark'
}) {
  return (
    <div
      className={`flex items-center p-[3px] rounded-[999px] shrink-0 ${
        variant === 'dark' ? 'bg-black/45' : 'bg-brand-soft'
      }`}
    >
      <button
        type="button"
        onClick={() => onChange('en')}
        className={`h-[34px] px-[14px] rounded-[999px] font-semibold text-body-small-plus cursor-pointer ${
          lang === 'en' ? 'bg-surface text-brand' : variant === 'dark' ? 'text-inverse/85' : 'text-slate-500'
        }`}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => onChange('hi')}
        className={`h-[34px] px-[14px] rounded-[999px] font-medium text-body-small-plus cursor-pointer ${
          lang === 'hi' ? 'bg-surface text-brand' : variant === 'dark' ? 'text-inverse/85' : 'text-slate-500'
        }`}
      >
        हिंदी
      </button>
    </div>
  )
}

/** The "Learn in 1 minute" pop-ups (all videos, player), for any page that opens them. */
export function LearnLayers() {
  const { learn } = useSettingsState()
  return (
    <>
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
    </>
  )
}

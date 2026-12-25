// Shown instead of the app on a phone (main.tsx): open Sell on a computer, or install the phone app.
import { useState } from 'react'
import SellLogo from '../../components/SellLogo'
import Button from '../../components/ui/Button'
import { shareLink } from '../../components/ui/shareLink'

/** Play Store page of the Sell app. Put the app's own page here once it is published; until then it opens a search. */
const PLAY_STORE = 'https://play.google.com/store/search?c=apps&q=Modulus%20Sell'

const SHOTS = [
  { src: '/figma/phone-app-home.webp', label: 'Today’s sales' },
  { src: '/figma/phone-app-checkout.webp', label: 'Quick checkout' },
  { src: '/figma/phone-app-products.webp', label: 'Your products' },
]

function Heading({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-col gap-[8px]">
      <h1 className="m-0 font-medium leading-[1.2] text-heading-h1 text-ink tracking-[-0.72px]">{title}</h1>
      <p className="m-0 leading-[1.4] text-tertiary text-body-medium">{text}</p>
    </div>
  )
}

export default function PhonePage() {
  const [copied, setCopied] = useState(false)
  const send = async () => {
    if (await shareLink('Sell on your computer', window.location.origin) !== 'copied') return
    setCopied(true)
    setTimeout(() => setCopied(false), 3000)
  }
  return (
    <main data-phone-page className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-[24px] pt-[24px] pb-[32px]">
      <header className="px-[16px]"><SellLogo /></header>

      <section className="flex flex-col gap-[16px] px-[16px]">
        <Heading title="Open this on your computer" text="This version of Sell is made for a big screen. Open the same link on your computer or laptop." />
        <div aria-hidden className="w-full">
          <div className="mx-[16px] overflow-clip rounded-t-[16px] border-[8px] border-b-0 border-neutral-950 bg-neutral-950">
            <img alt="" className="block w-full rounded-t-[8px]" width={1440} height={900} src="/figma/phone-desktop.webp" />
          </div>
          <div className="h-[8px] w-full rounded-b-[8px] bg-neutral-330" />
        </div>
        <Button className="w-full" variant="secondary" onClick={send}>{copied ? 'Link copied' : 'Send link to my computer'}</Button>
      </section>

      <div className="mx-[16px] border-t border-dashed border-default" />

      <section className="flex flex-col gap-[16px]">
        <div className="px-[16px]"><Heading title="On your phone? Get the app" text="Make bills, take payments and check your sales from your phone." /></div>
        <ul className="no-scrollbar m-0 flex list-none snap-x snap-mandatory scroll-px-[16px] gap-[16px] overflow-x-auto px-[16px] py-0">
          {SHOTS.map(s => (
            <li key={s.src} className="flex w-[184px] shrink-0 snap-start flex-col items-center gap-[8px]">
              <img alt={`Sell phone app: ${s.label}`} className="block h-auto w-full rounded-[24px] border-[4px] border-neutral-950 bg-neutral-950" width={412} height={940} src={s.src} />
              <span className="leading-[normal] text-default text-body-medium">{s.label}</span>
            </li>
          ))}
        </ul>
        <div className="px-[16px]">
          <Button className="w-full" onClick={() => window.open(PLAY_STORE, '_blank', 'noopener')}>Download from Play Store</Button>
        </div>
      </section>
    </main>
  )
}

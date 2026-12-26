// 09a/09b/09c · BUY Store · Create store pop-up (Figma 3513:64809, 3513:65481, 3513:66390, 960 wide):
// Square dashed Store logo uploader + Banner (Optional) uploader with Change/Remove controls,
// Store name, Store link with live availability feedback (green available / red taken),
// Helpline picked from the saved numbers, blush review notice banner, and Esc / Ctrl↵ actions.
import BuyImg from '../../components/ui/BuyImg'
import type { CropOpts } from '../../components/ui/SquareCrop'
import { usePhotoPick } from '../../components/ui/usePhotoPick'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { FrameBox, StagePortal } from '../../nav'
import Overlay from '../../components/ui/Overlay'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import CloseButton from '../../components/ui/CloseButton'
import { KBD_ENTER } from '../../components/ui/Kbd'
import { useExit } from '../../components/ui/useExit'
import PhoneSelect from '../../components/PhoneSelect'
import { useActiveStore } from '../../data/activeStore'
import { slugify } from './buystoreState'
import { useSettingsState } from '../settings/settingsState'
import { FieldLabel, TextField } from '../products/addproduct/parts/fields'

const f = (n: string) => `/figma/buy-${n}.svg`
const TAKEN_SLUGS = new Set(['urban-threads', 'costal-catch-blr', 'store-m17', 'modulus', 'buy', 'shop'])

const Help = ({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'ok' | 'error' }) => {
  const color =
    tone === 'ok' ? 'text-success-570' : tone === 'error' ? 'text-danger-640' : 'text-neutral-480'
  return <p className={`font-normal leading-[1.2] text-body-small w-full ${color}`}>{children}</p>
}

/** One picture, cropped (square logo, wide banner) → preview data URL. */
function useImagePick(opts: CropOpts, saved: string | null = null): [string | null, () => void, () => void, ReactNode] {
  const [url, setUrl] = useState(saved)
  const { popup, pick } = usePhotoPick(([u]) => setUrl(u), { ...opts, single: true })
  return [url, pick, () => setUrl(null), popup]
}

type StoreSubmitData = { name: string; link: string; phone: string; logo: string | null; banner: string | null }

export default function CreateStore({
  onClose,
  onSubmit,
  initial,
}: {
  onClose: () => void
  onSubmit: (data: StoreSubmitData) => void
  /** Edit store details (BUY Store · Manage): opens filled in, saves straight away, no review */
  initial?: StoreSubmitData
}) {
  const editing = !!initial
  const storeName = useActiveStore().name // a new BUY store starts with the shop's own name
  const initialSlug = initial?.link.replace(/^modulusbuy\.com\//, '') ?? slugify(storeName)
  const [closing, close] = useExit(onClose)
  const [banner, pickBanner, clearBanner, bannerInput] = useImagePick({ aspect: 3, note: 'Banners are wide (3 : 1)' }, initial?.banner)
  const [logo, pickLogo, clearLogo, logoInput] = useImagePick({ note: 'Logos are square' })
  const [name, setName] = useState(initial?.name ?? storeName)
  const [link, setLink] = useState(initialSlug)
  const [linkEdited, setLinkEdited] = useState(editing)
  const { contactPhone } = useSettingsState().storeDetails
  const [phone, setPhone] = useState(initial?.phone ?? contactPhone)

  const onName = (v: string) => {
    setName(v)
    if (!linkEdited) setLink(slugify(v))
  }

  const cleanLink = link.replace(/-+$/, '')
  const linkStatus: 'idle' | 'available' | 'taken' = !cleanLink
    ? 'idle'
    : editing && cleanLink === initialSlug
      ? 'available' // the store's own link
    : TAKEN_SLUGS.has(cleanLink)
      ? 'taken'
      : 'available'

  const ready = (editing || !!logo) && !!name.trim() && !!cleanLink && linkStatus === 'available'

  const submit = () => {
    if (!ready) return
    onSubmit({ name: name.trim(), link: `modulusbuy.com/${cleanLink}`, phone: phone.trim(), logo: logo ?? initial?.logo ?? null, banner })
    close()
  }

  const keys = useRef({ close, submit, ready })
  keys.current = { close, submit, ready }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (document.querySelector('[data-menu]')) return // the open phone list has the keys
      if (e.key === 'Escape') {
        e.stopPropagation()
        keys.current.close()
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && keys.current.ready) {
        e.preventDefault()
        e.stopPropagation()
        keys.current.submit()
      }
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])

  const linkBoxClass = linkStatus === 'available' ? '' : linkStatus === 'taken' ? 'not-focus-within:border-danger-640!' : 'not-focus-within:border-default!'
  const linkPrefixClass =
    linkStatus === 'available'
      ? 'bg-success-40 border-success-570 text-success-570'
      : 'bg-buy/8 border-default text-buy'

  return (
    <StagePortal>
      <div className="absolute inset-0 z-50">
        <div className={closing ? 'fade-out' : ''}>
          <Overlay onClick={close} />
        </div>
        <FrameBox>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editing ? 'Edit store details' : 'Create your BUY store'}
            style={{ left: 240, top: 210, width: 960 }}
            className={`absolute bg-surface flex flex-col gap-[24px] items-start p-[24px] rounded-[28px] shadow-[0_24px_64px_--alpha(var(--color-primary-930)/28%)] ${
              closing ? 'pop-out' : 'pop-in'
            }`}
          >
            {/* Header */}
            <div className="flex gap-[8px] items-center w-full">
              <div className="flex flex-1 flex-col gap-[4px] items-start min-w-px leading-[1.1] whitespace-nowrap">
                <p className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">{editing ? 'Edit store details' : 'Create your BUY store'}</p>
                <p className="font-normal text-tertiary text-body-small tracking-[-0.24px]">
                  {editing ? 'Change your logo, banner, store link or helpline' : 'Add your logo, banner and store link · you can change these later'}
                </p>
              </div>
              <CloseButton onClick={close} />
            </div>

            {/* Body: Left (Store logo + Banner) | Right (Store name + Store link + Helpline) */}
            <div className="flex gap-[32px] items-start w-full">
              {/* Left Column */}
              <div className="flex flex-1 flex-col gap-[20px] items-start min-w-0">
                {/* Field · Store logo */}
                <div className="flex flex-col gap-[8px] items-start w-full">
                  <div className="flex font-medium gap-[4px] items-center text-body-small">
                    <span className="text-secondary">Store logo</span>
                    <span className="text-danger-640">*</span>
                  </div>
                  <div className="flex gap-[16px] items-center w-full">
                    {logo ? (
                      <>
                        <div className="border border-default rounded-[20px] overflow-hidden shrink-0 size-[96px]">
                          <img alt="Uploaded store logo" className="size-full object-cover pop-in" src={logo} />
                        </div>
                        <div className="flex flex-1 flex-col gap-[6px] items-start min-w-0">
                          <p className="font-medium text-neutral-930 text-body-medium">Logo added</p>
                          <p className="text-tertiary text-body-small">
                            Square · JPG · shows on your store page and bills
                          </p>
                          <div className="flex gap-[16px] items-start text-body-small-plus">
                            <button
                              type="button"
                              onClick={pickLogo}
                              className="font-semibold text-buy hover:underline cursor-pointer"
                            >
                              Change
                            </button>
                            <button
                              type="button"
                              onClick={clearLogo}
                              className="font-medium text-tertiary hover:text-neutral-930 cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={pickLogo}
                          className="press bg-surface border border-dashed border-neutral-320 hover:border-buy flex flex-col gap-[6px] items-center justify-center rounded-[20px] shrink-0 size-[96px] transition-colors cursor-pointer"
                        >
                          <BuyImg className="size-[28px]" src="/figma/buy-cs-image02.svg" />
                          <span className="font-medium text-buy text-body-small whitespace-nowrap">
                            Upload logo
                          </span>
                        </button>
                        <div className="flex flex-1 flex-col gap-[4px] items-start min-w-0">
                          <p className="font-medium text-neutral-930 text-body-medium">Square image, at least 400 × 400</p>
                          <p className="text-tertiary text-body-small">PNG or JPG · shows on your store page and bills</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Field · Banner (Optional) */}
                <div className="flex flex-col gap-[8px] items-start w-full">
                  <div className="flex gap-[4px] items-start text-body-small">
                    <span className="font-medium text-secondary">Banner</span>
                    <span className="text-tertiary">(Optional)</span>
                  </div>
                  {banner ? (
                    <div className="border border-default relative h-[140px] rounded-[20px] overflow-hidden w-full flex items-end justify-end p-[12px]">
                      <img alt="Store banner" className="absolute inset-0 size-full object-cover fade-in" src={banner} />
                      <div className="relative flex gap-[8px] items-center">
                        <button
                          type="button"
                          onClick={pickBanner}
                          className="press bg-white/95 hover:bg-surface flex gap-[8px] items-center px-[16px] py-[8px] rounded-[50px] shadow-xs cursor-pointer"
                        >
                          <img alt="" className="size-[14px]" src="/figma/buy-cs-edit.svg" />
                          <span className="font-medium text-buy text-body-small">Change</span>
                        </button>
                        <button
                          type="button"
                          onClick={clearBanner}
                          className="press bg-white/95 hover:bg-surface flex gap-[8px] items-center px-[16px] py-[8px] rounded-[50px] shadow-xs cursor-pointer"
                        >
                          <img alt="" className="size-[14px]" src="/figma/buy-cs-trash.svg" />
                          <span className="font-medium text-danger-640 text-body-small">Remove</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={pickBanner}
                      className="press bg-surface border border-dashed border-neutral-320 hover:border-buy flex flex-col gap-[6px] h-[140px] items-center justify-center rounded-[20px] w-full transition-colors cursor-pointer"
                    >
                      <BuyImg className="size-[28px]" src="/figma/buy-cs-image02.svg" />
                      <span className="font-medium text-buy text-body-medium">Add banner</span>
                      <span className="text-tertiary text-body-small">Wide photo of your shop or products · 1200 × 400</span>
                    </button>
                  )}
                </div>

                {bannerInput}
                {logoInput}
              </div>

              {/* Right Column */}
              <div className="flex flex-1 flex-col gap-[20px] items-start min-w-0">
                <div className="flex flex-col gap-[4px] items-start w-full">
                  <FieldLabel required>Store name</FieldLabel>
                  <TextField
                    value={name}
                    onChange={onName}
                    placeholder="e.g. Basant Clothing Stores"
                    inputProps={{ autoFocus: true }}
                    
                  />
                </div>

                <div className="flex flex-col gap-[4px] items-start w-full">
                  <FieldLabel required>Store link</FieldLabel>
                  <TextField
                    value={link}
                    placeholder="your-store-name"
                    className={`!p-0 !pr-[16px] !gap-[12px] ${linkBoxClass}`}
                    onChange={v => {
                      setLinkEdited(true)
                      setLink(slugify(v) + (v.endsWith('-') || v.endsWith(' ') ? '-' : ''))
                    }}
                    prefix={
                      <span
                        className={`flex h-full items-center self-stretch border-r pl-[16px] pr-[12px] font-medium leading-[1.2] text-body-medium whitespace-nowrap transition-colors ${linkPrefixClass}`}
                      >
                        modulusbuy.com/
                      </span>
                    }
                    suffix={
                      linkStatus === 'available' ? (
                        <img alt="Link available" className="size-[20px] shrink-0" src="/figma/buy-cs-link-ok.svg" />
                      ) : linkStatus === 'taken' ? (
                        <img alt="Link taken" className="size-[20px] shrink-0" src="/figma/buy-cs-link-taken.svg" />
                      ) : undefined
                    }
                  />
                  {linkStatus === 'available' ? (
                    <Help tone="ok">Great — this link is available.</Help>
                  ) : linkStatus === 'taken' ? (
                    <Help tone="error">Sorry, this link is already taken. Try another one.</Help>
                  ) : (
                    <Help>This becomes your store’s link on BUY — share it on WhatsApp and Instagram.</Help>
                  )}
                </div>

                <div className="flex flex-col gap-[4px] items-start w-full">
                  <FieldLabel>Store helpline</FieldLabel>
                  <PhoneSelect buy label="Store helpline" icon={f('call')} value={phone} onChange={setPhone} />
                  <Help>Customers call this number from your store page. It uses your main number unless you change it.</Help>
                </div>
              </div>
            </div>

            {/* Review note (BUY soft blush #a522260d) · not shown when editing a live store */}
            {!editing && <div className="bg-buy/5 flex gap-[10px] items-center px-[16px] py-[12px] rounded-[16px] w-full">
              <img alt="" className="block size-[20px] shrink-0" src={f('clock')} />
              <p className="flex-1 min-w-px font-normal leading-[1.2] text-neutral-760 text-body-small">
                We review every store before it goes live. This usually takes 1–2 business days — we’ll notify you when it’s approved.
              </p>
            </div>}

            <img alt="" className="h-px w-full block" src="/figma/buy-cs-separator.svg" />

            <PopupFooter
              hints={[
                { k: 'Esc', label: 'Cancel' },
                { k: 'Ctrl', icon: KBD_ENTER, label: editing ? 'Save changes' : 'Submit for review' },
              ]}
              actions={
                <>
                  <Button variant="secondary" onClick={close}>
                    Cancel
                  </Button>
                  <Button
                    disabled={!ready}
                    onClick={submit}
                    className={`transition-colors duration-200 ${!ready ? '!bg-neutral-260 !opacity-100' : ''}`}
                  >
                    {editing ? 'Save changes' : 'Submit for review'}
                  </Button>
                </>
              }
            />
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}

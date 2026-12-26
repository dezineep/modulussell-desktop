// The active shop in the BUY app's own shape, for the phone previews (scripts/buy-app).
import { useMemo } from 'react'
import { BUY_DELIVERY_FEE, BUY_GST, SAMPLE_STORE, STORE_LOGO } from '../../data/buy'
import { useDeliveryZones } from '../delivery/data'
import { buyOffersOf, offersStore } from '../offers/data'
import { ALL_CATEGORIES, LOW_AT, variantsOf, type Product, type VariantOption } from '../products/data'
import { products } from '../products/store'
import { useSettingsState, type StoreAddress } from '../settings/settingsState'
import { storeTypeImg } from '../settings/storeTypes'
import { useBuyStoreState, useCod } from './buystoreState'

/** the variants on BUY; sold-out ones stay, struck through, while another is in stock */
function shownVariants(p: Product) {
  const all = variantsOf(p), on = all.filter(v => v.featuredOnBuy)
  const list = on.length ? on : all
  return list.some(v => v.stock > 0) ? list : []
}

function forBuy(p: Product, vs: VariantOption[]) {
  const first = vs.find(v => v.stock > 0), price = first?.price ?? p.priceNum
  const pieces = p.unit === 'pc', one = pieces ? 'Piece' : p.unit, name = (n: number) => (pieces ? `${n} x Piece${n > 1 ? 's' : ''}` : `${n} ${p.unit}`)
  const left = first ? vs.reduce((n, v) => n + v.stock, 0) : p.stock ?? 0
  const tiers = p.bulk?.length ? p.bulk : undefined
  return {
    id: p.id, name: p.name, cat: p.categoryLeaf, sub: null, desc: p.draft?.buyDescription ?? '', tag: `1 ${one}`,
    img: [...new Set([p.img, ...vs.map(v => v.img)])].filter(Boolean), price, mrp: Math.max(first?.mrp ?? p.mrpNum ?? 0, price),
    left: left <= LOW_AT ? left : undefined,
    opts: (first?.attrs ?? []).map((_, i) => ({ name: p.attrRows?.[i]?.name ?? 'Option', values: [...new Set(vs.map(v => v.attrs[i]))].map(v => ({ v })) })),
    vars: first && vs.map(v => ({ attrs: v.attrs, price: v.price, mrp: Math.max(v.mrp ?? 0, v.price), stock: v.stock, img: v.img === p.img ? undefined : v.img })),
    tiers,
    packs: [{ n: 1, label: name(1) }, ...(tiers ?? []).map((t, i, all) => ({ n: t.from, label: name(t.from), best: i === all.length - 1 }))],
    custom: tiers && { unit: p.unit, units: pieces ? 'pcs' : p.unit, min: 2, max: Math.min(999, Math.max(2, left)) },
  }
}

/** two short lines, split near the middle */
function twoLines(text: string) {
  const w = text.split(' ')
  const cut = w.slice(1).map((_, i) => i + 1).sort((a, b) => Math.abs(w.slice(0, a).join(' ').length * 2 - text.length) - Math.abs(w.slice(0, b).join(' ').length * 2 - text.length))[0]
  return cut ? [w.slice(0, cut).join(' '), w.slice(cut).join(' ')] : [text]
}

/** the address as customers read it, and what to look for on the map: the exact place first */
function placeOf({ shopNo, road, city, district, state, pincode }: StoreAddress) {
  const parts = (...p: string[]) => p.filter((x, i) => x && !p[i - 1]?.endsWith(x)).join(', ')
  return {
    area: [parts(shopNo, road, city), pincode].filter(Boolean).join(' - '),
    places: [parts(road, city, state), parts(city, district, state), parts(district, state)].filter(Boolean),
  }
}

export const useBuyOffers = () => { const all = offersStore.use(); return useMemo(() => buyOffersOf(all), [all]) }

/** customers see it: switched on, with a photo and something in stock */
export const isOnBuy = (p: Product) => p.featuredOnBuy && !!p.img && (variantsOf(p).length ? shownVariants(p).length > 0 : (p.stock ?? 0) > 0)

/** `demo`: a sample clothing store for owners without one, with the owner's own address, days, contact and offers */
export function useBuyShop(demo = false) {
  const all = products.use(), offers = useBuyOffers()
  const { profile } = useBuyStoreState()
  const { storeDetails, address } = useSettingsState()
  // what the first delivery zone charges to start with
  const zone = useDeliveryZones().find(z => z.active), zoneFee = Number(zone?.tiers[0]?.amount.replace(/\D/g, '') ?? 0)
  // ways to pay: online through Razorpay, cash on delivery up to the zone's limit
  const cod = useCod(), online = !!storeDetails.razorpay, codUpTo = (online && Number(zone?.maxCod?.replace(/\D/g, ''))) || Infinity
  return useMemo(() => {
    const type = storeDetails.storeTypes[0] ?? 'General Store'
    const own = { ...placeOf(address), phone: profile.phone, days: storeDetails.openDays.map(d => [d.day, d.from ?? null, d.to]) }
    const shop = { offers, gst: BUY_GST, deliveryFee: zoneFee || BUY_DELIVERY_FEE, pay: demo ? { online: true, codUpTo: Infinity } : { online, codUpTo: cod ? codUpTo : 0 } }
    if (demo) return { ...shop, store: { ...own, ...SAMPLE_STORE } }
    const list = all.filter(isOnBuy).map(p => forBuy(p, shownVariants(p)))
    return {
      ...shop,
      store: { ...own, name: profile.name, slug: profile.link.split('/').pop(), logo: profile.logo ?? STORE_LOGO, category: type, about: storeDetails.tagline },
      banner: profile.banner, products: list,
      // the product page opens on one with sizes or colours, so picked options show the store colour too
      sample: (list.find(p => p.opts.length > 1) ?? list[0])?.id,
      categories: [{ id: 'all', label: ['All', 'Products'], img: storeTypeImg(type) },
        ...ALL_CATEGORIES.filter(c => list.some(p => p.cat === c.label)).map(c => ({ id: c.label, name: c.label, label: twoLines(c.label), img: c.img, subs: [] }))],
    }
  }, [demo, all, offers, profile, storeDetails, address, zoneFee, online, cod, codUpTo])
}

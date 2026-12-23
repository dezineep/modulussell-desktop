// The shop this phone shows: Sell puts it on the <iframe> (src/screens/buystore/buyShop.ts).
import { SAMPLE_SHOPPERS } from '@sell/data/buy'

export const frame = window.frameElement
export const shop = frame.buyShop
export const opensOnProduct = frame.buyPage === 'product'
/** the product a product page shows */
export const samplePid = products => shop.sample ?? products[0].id
/** who shops on this phone: { user, addr } */
export const shopper = SAMPLE_SHOPPERS[Math.floor(Math.random() * SAMPLE_SHOPPERS.length)]

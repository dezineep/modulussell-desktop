// The BUY colour each store has picked (BUY Red until it picks one). Everything BUY in Sell reads it:
// `text-buy`, `bg-buy/10`… in class names, `<BuyImg>` for icon files.
import { useLayoutEffect } from 'react'
import { useActiveStore } from './activeStore'
import { createStore } from './store'
import { BUY_RED, storeTheme } from './storeTheme'

const colours = createStore<Record<string, string>>({})
export const setStoreColour = (storeId: string, hex: string) => colours.set(all => ({ ...all, [storeId]: hex }))

/** the open store's colour, #rrggbb, as the owner picked it */
export function useStoreColour() {
  const { id } = useActiveStore()
  return colours.use()[id] ?? BUY_RED
}
/** the shade buttons, text and icons use: deep enough for white text */
export const useBuyColour = () => storeTheme(useStoreColour()).main

/** Puts the open store's colour behind the `buy` colour token (src/index.css). Used once, in App. */
export function useBuyTheme() {
  const main = useBuyColour()
  useLayoutEffect(() => { document.documentElement.style.setProperty('--color-buy', main) }, [main])
}

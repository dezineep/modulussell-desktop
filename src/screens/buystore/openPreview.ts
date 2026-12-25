import { oneShot } from '../../data/oneShot'
/** Home's start guide › Place a test order: BUY Store opens on its preview, where an order can be placed as a customer */
export const storePreviewOpen = oneShot<true>()
export const openStorePreview = () => storePreviewOpen.ask(true)

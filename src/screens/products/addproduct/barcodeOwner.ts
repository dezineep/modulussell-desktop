import { productWithCode } from '../../newbill/scanLookup'
import { EXISTING_BARCODE_COLLISION } from './addProductState'

/** Name of the product that already has this barcode, if any (two products can't share one). */
export const barcodeOwner = (code: string): string | undefined => EXISTING_BARCODE_COLLISION[code] ?? productWithCode(code)

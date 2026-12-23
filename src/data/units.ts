// What a product is sold in: the name the shopkeeper picks → the short form on prices and stock ("₹40/g"). Common ones first.
const SHORT = {
  Piece: 'pc', Kg: 'kg', g: 'g', Litre: 'L', ml: 'ml', Pack: 'pack', Box: 'box', Dozen: 'dozen', Pair: 'pair', Set: 'set', Bundle: 'bundle',
  Bag: 'bag', Bottle: 'bottle', Carton: 'carton', Carat: 'carat', Metre: 'm', Feet: 'ft',
} as const
export type Unit = keyof typeof SHORT
export const UNITS = Object.keys(SHORT) as Unit[]

export const getUnitShort = (unit: string): string => SHORT[unit as Unit] ?? 'pc'
/** back from the short form on a saved product */
export const unitFromShort = (short: string): Unit => UNITS.find(u => SHORT[u].toLowerCase() === short.toLowerCase()) ?? 'Piece'
/** least a customer can order, until the shop sets it: half a kilo or litre, one of anything else */
export const usualMin = (unit: string) => (unit === 'Kg' || unit === 'Litre' ? '0.5' : '1')
/** weight, volume and length read wrong without their unit ("250 sold") */
export const isMeasure = (short: string) => /^(kg|g|l|ml|carat|m|ft)$/i.test(short)

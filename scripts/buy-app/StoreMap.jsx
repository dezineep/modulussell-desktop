// The shop on the map, found from its address in Sell: the street, else its town.
import { useEffect, useState } from 'react'
import { STORE } from '@buy/data.js'
import { MapPin } from '@buy/ui.jsx'
import { iconUrl } from '@buy/catIcons.js'
import LiveMap, { geocode } from '@buy/LiveMap.jsx'

const ZOOM = [16, 14, 11]
let found // kept while the phone is open

const look = async () => {
  for (const [i, place] of STORE.places.entries()) {
    const center = await geocode(place)
    if (center) return { center, zoom: ZOOM[i] }
  }
}
export default function StoreMap() {
  const [at, setAt] = useState(null)
  useEffect(() => { let on = true; (found ??= look().catch(() => { found = undefined })).then(p => on && p && setAt(p)); return () => { on = false } }, [])
  const pin = <MapPin icon={iconUrl('store-01')} />
  return at ? <LiveMap center={at.center} zoom={at.zoom} interactive={false}>{pin}</LiveMap> : <div className="ba-lmap static">{pin}</div>
}

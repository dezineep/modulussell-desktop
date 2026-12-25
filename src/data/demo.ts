// Demo only: shows the sample shop on another kind of day, from the page address. Goes away with the sample data.
// ?day=quiet (no bills yet) · slow (sold, costs not covered) · closed (no bills, shop shut) · new (never billed) · ?credit=off (no customer buys on credit)
import { NEW_SHOP } from './fresh'

const asked = new URLSearchParams(location.search)
export const DEMO_DAY = NEW_SHOP ? 'new' : asked.get('day') as 'quiet' | 'slow' | 'closed' | 'new' | null
export const DEMO_NO_CREDIT = asked.get('credit') === 'off' || DEMO_DAY === 'new'

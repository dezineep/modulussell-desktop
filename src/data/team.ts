// Mock team (staff). Replace TEAM with the API response (GET /team). Every staff list in the app derives from it.
import { NEW_SHOP } from './fresh'
import { TODAY } from './today'

export type TeamRole = 'Owner' | 'Admin' | 'Manager' | 'Employee' | 'Delivery Partner'

export type TeamMember = {
  id: string
  name: string
  phone: string
  role: TeamRole
  /** "Assistant Manager"; optional */
  title?: string
  joined: string
  active: boolean
}

export const TEAM: TeamMember[] = NEW_SHOP ? [
  { id: 'm1', name: NEW_SHOP.owner.name, phone: NEW_SHOP.owner.phone, role: 'Owner', joined: TODAY.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }), active: true },
] : [
  { id: 'm1', name: 'Souradeep Debnath', phone: '+91 98765 43210', role: 'Owner', joined: 'May 2024', active: true },
  { id: 'm2', name: 'Anirban Nandy', phone: '+91 98301 44120', role: 'Manager', joined: 'Aug 2024', active: true },
  { id: 'm3', name: 'Koushik Saha', phone: '+91 90512 77890', role: 'Admin', joined: 'Nov 2024', active: true },
  { id: 'm4', name: 'Rohan Tewari', phone: '+91 81002 33114', role: 'Employee', joined: 'Jan 2025', active: true },
  { id: 'm5', name: 'Megha Karmakar', phone: '+91 94321 55678', role: 'Employee', joined: 'Feb 2025', active: true },
  { id: 'm6', name: 'Tania Naskar', phone: '+91 98364 11229', role: 'Employee', joined: 'Feb 2025', active: true },
  { id: 'm7', name: 'Arjun Ghosh', phone: '+91 97482 60190', role: 'Employee', joined: 'Mar 2025', active: true },
  { id: 'm8', name: 'Suman Mondal', phone: '+91 89811 22450', role: 'Employee', joined: 'Apr 2025', active: true },
  { id: 'm9', name: 'Neha Roy', phone: '+91 96740 88210', role: 'Employee', joined: 'May 2025', active: true },
  { id: 'm10', name: 'Bikram Pal', phone: '+91 91632 45901', role: 'Employee', joined: 'Jun 2025', active: true },
  { id: 'm11', name: 'Yash Mal', phone: '+91 82401 77654', role: 'Delivery Partner', joined: 'Jul 2025', active: true },
  { id: 'm12', name: 'Subhajit Yadav', phone: '+91 98744 21098', role: 'Delivery Partner', joined: 'Aug 2025', active: true },
  { id: 'm13', name: 'Jitendra Sheikh', phone: '+91 93310 66543', role: 'Delivery Partner', joined: 'Sep 2025', active: true },
  { id: 'm14', name: 'Imran Khan', phone: '+91 90076 34122', role: 'Delivery Partner', joined: 'Oct 2025', active: true },
  { id: 'm15', name: 'Raju Pramanik', phone: '+91 86970 11902', role: 'Delivery Partner', joined: 'Nov 2025', active: true },
]

/** People who can take credit for a sale (Billed By, Sales by staff): active, not delivery partners. The first is the signed-in owner. */
export const SALES_STAFF = TEAM.filter(m => m.active && m.role !== 'Delivery Partner')

// The five roles, as in the phone app (A1 Add member): one list for Team, Add member and Edit member.
import type { TeamRole } from '../../data/team'

export const ROLES: { role: TeamRole; heading: string; can: string; icon: string; iconOn: string }[] = [
  { role: 'Owner', heading: 'Owners', can: 'Full access to the whole store', icon: '/figma/st-9d8bcedc6c9cff3e.svg', iconOn: '/figma/hg-owner-on.svg' },
  { role: 'Admin', heading: 'Admins', can: 'Runs the store and its team', icon: '/figma/hg-admin.svg', iconOn: '/figma/hg-admin-on.svg' },
  { role: 'Manager', heading: 'Managers', can: 'Bills, orders, products and stock', icon: '/figma/st-325f00c9f1a679f4.svg', iconOn: '/figma/st-e56f6b787c738647.svg' },
  { role: 'Employee', heading: 'Employees', can: 'Gets credit for sales, no billing', icon: '/figma/st-5154d5a865cf1153.svg', iconOn: '/figma/st-e141978bf7a8eca7.svg' },
  { role: 'Delivery Partner', heading: 'Delivery partners', can: 'Delivers BUY orders', icon: '/figma/st-1570311aee3aeed1.svg', iconOn: '/figma/hg-delivery-on.svg' },
]

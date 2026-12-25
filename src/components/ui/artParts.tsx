// The parts every drawing is made of (Figma "illus"): navy lines, two lavenders, gold, a ground line and sparkles.
import type { ReactNode } from 'react'

export const NAVY = '#2A2580', PALE = '#E4E2FB', LILAC = '#9A96EC', GOLD = '#F6C453'
export const line = { stroke: NAVY, strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
export const thin = { ...line, strokeWidth: 1.5 }

/** Places a part; the motion sits on the inner group, so the two transforms don't fight. */
export const At = ({ x, y, turn = 0, move, wait, children }: { x: number; y: number; turn?: number; move?: string; wait?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}><g className={move} style={wait ? { animationDelay: `${wait}ms` } : undefined}>{children}</g></g>
)
export const Spark = ({ x, y, wait }: { x: number; y: number; wait: number }) => (
  <path className="ill-twinkle" style={{ animationDelay: `${wait}ms` }} d={`M${x} ${y - 7}V${y + 7}M${x - 7} ${y}H${x + 7}`} stroke={GOLD} strokeWidth="2.4" strokeLinecap="round" />
)
export const Ground = ({ from, to, y }: { from: number; to: number; y: number }) => <path d={`M${from} ${y}H${to}`} stroke={PALE} strokeWidth="4" strokeLinecap="round" />

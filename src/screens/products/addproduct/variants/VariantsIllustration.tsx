// illus/variants (Figma 3a hint card, 108×72): three jars S / M / L on a ground line, joined by branches,
// each with a size tag, plus sparks. Layer boxes copied from Figma; motion lives in index.css (.apv-*).
import type { CSSProperties } from 'react'
import { ill } from './assets'

type Jar = { x: number; y: number; w: number; h: number; body: string; lid: string; label: [number, number, number, number]; line: [number, number, number]; cls: string }

const NAVY = '#2a2580'
const JARS: Jar[] = [
  { x: 12.6, y: 42.3, w: 19.8, h: 23.4, body: '#ffffff', lid: '#e4e2fb', label: [5.4, 12.44, 9, 4.05], line: [7.43, 14.01, 4.95], cls: 'apv-s' },
  { x: 41.85, y: 36, w: 24.3, h: 29.7, body: '#e4e2fb', lid: '#9a96ec', label: [6.53, 15.08, 11.25, 5.4], line: [9, 17.33, 6.3], cls: 'apv-m' },
  { x: 70.65, y: 30.6, w: 29.7, h: 35.1, body: '#9a96ec', lid: '#e4e2fb', label: [7.88, 17.35, 13.95, 6.3], line: [11.03, 20.05, 7.65], cls: 'apv-l' },
]

const abs = (x: number, y: number, w: number, h: number): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h })

function JarShape({ j }: { j: Jar }) {
  const bw = j.w - 1.8 // body is 0.9 inset each side
  return (
    <div className={j.cls} style={abs(j.x, j.y, j.w, j.h)}>
      <div style={{ ...abs(0.9, 4.5, bw, j.h - 4.5), background: j.body, border: `0.675px solid ${NAVY}`, borderRadius: 2.7 }} />
      <div style={{ ...abs(0, 1.35, j.w, 5.85), background: j.lid, border: `0.675px solid ${NAVY}`, borderRadius: 1.8 }} />
      <div style={{ ...abs(j.label[0], j.label[1], j.label[2], j.label[3]), background: '#fff', border: `0.563px solid ${NAVY}`, borderRadius: 1.35 }} />
      <div style={{ ...abs(j.line[0], j.line[1], j.line[2], 0.9), background: '#9a96ec', borderRadius: 0.45 }} />
    </div>
  )
}

const TAGS = [
  { src: ill.tagS, box: [23.89, 37.8, 9.166, 7.199], rot: 14, cls: 'apv-tag-s' },
  { src: ill.tagM, box: [58.46, 31.5, 8.915, 6.725], rot: 10, cls: 'apv-tag-m' },
  { src: ill.tagL, box: [91.48, 27, 9.372, 7.639], rot: 18, cls: 'apv-tag-l' },
] as const

const SPARKS = [
  { src: ill.spark1, x: 9, y: 18, s: 4.05, d: '0s' },
  { src: ill.spark2, x: 96.3, y: 11.7, s: 3.15, d: '.05s' },
  { src: ill.spark3, x: 50.4, y: 9.9, s: 3.15, d: '.1s' },
  { src: ill.dot, x: 36, y: 13.5, s: 2.25, d: '.08s' },
]

export default function VariantsIllustration() {
  return (
    <div aria-hidden className="relative h-[72px] w-[108px] shrink-0">
      <div style={{ ...abs(9, 65.7, 90, 1.8), background: '#ececf1', borderRadius: 0.9 }} />
      <img alt="" src={ill.branchL} className="apv-bl block" style={abs(23.4, 26.96, 30.6, 12.644)} />
      <img alt="" src={ill.branchR} className="apv-br block" style={abs(54, 22.13, 31.5, 11.169)} />
      {JARS.map(j => <JarShape key={j.cls} j={j} />)}
      {TAGS.map(t => (
        <div key={t.cls} className="flex items-center justify-center" style={abs(t.box[0], t.box[1], t.box[2], t.box[3])}>
          <div style={{ transform: `rotate(${t.rot}deg)` }}>
            <img alt="" src={t.src} className={`${t.cls} block h-[5.4px] w-[8.1px] max-w-none`} />
          </div>
        </div>
      ))}
      {SPARKS.map(s => (
        <img key={s.src} alt="" src={s.src} className="apv-spark block max-w-none" style={{ ...abs(s.x, s.y, s.s, s.s), animationDelay: s.d }} />
      ))}
    </div>
  )
}

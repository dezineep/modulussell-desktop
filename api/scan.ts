// Passes scans from the iPhone scanner page on to ntfy.sh, which takes messages from servers but not from web pages
// (docs.ntfy.sh/publish, "Publishing from a website"). Runs on Vercel. It sees only locked text: the key stays in the
// phone and in Sell. Accepts nothing but such messages, from this site's own page.
const TOPIC = /^sellscan-[0-9a-f]{32}$/
const LOCKED = /^[\w-]{20,4000}$/ // the relay's own limit for one message
const PER_MINUTE = 60

const recent = new Map<string, number[]>()
/** per server instance; enough to stop one phone or script flooding the relay */
function tooMany(ip: string) {
  const now = Date.now(), times = (recent.get(ip) ?? []).filter(t => now - t < 60_000)
  if (recent.size > 1000) recent.clear()
  recent.set(ip, [...times, now])
  return times.length >= PER_MINUTE
}
const reply = (status: number) => new Response(null, { status })

export async function POST(request: Request) {
  const url = new URL(request.url), topic = url.searchParams.get('to') ?? ''
  const origin = request.headers.get('origin')
  if (origin?.replace(/^https?:\/\//, '') !== (request.headers.get('host') ?? url.host)) return reply(403)
  if (Number(request.headers.get('content-length') ?? 0) > 4000) return reply(413)
  const body = await request.text()
  if (!TOPIC.test(topic) || !LOCKED.test(body)) return reply(400)
  if (tooMany(request.headers.get('x-real-ip') ?? '')) return reply(503)
  try {
    const r = await fetch(`https://ntfy.sh/${topic}`, { method: 'POST', body, signal: AbortSignal.timeout(5000) })
    return reply(r.ok ? 204 : r.status === 429 ? 429 : 502)
  } catch { return reply(502) }
}

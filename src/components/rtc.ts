// A direct line between an iPhone's scanner page and Sell for photos: nothing is stored on the way and no server carries it.
// Only the two short setup messages go through the relay. Shared by phoneDirect.ts (Sell) and screens/scan/photoLine.ts.
export const newLine = () => new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] })

/** This side's setup text once its addresses are known (at most 2.5 s), short enough for one relay message. */
export async function setupText(pc: RTCPeerConnection) {
  await new Promise<void>(done => {
    const timer = setTimeout(done, 2500)
    const look = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(timer); done() } }
    pc.addEventListener('icegatheringstatechange', look)
    look()
  })
  return pc.localDescription!.sdp.split('\r\n').filter(l => !/^a=candidate:\S+ \d+ tcp/i.test(l)).join('\r\n')
}

let ctx = null

export function initAudio() {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
}

function tone(freq, dur, type = 'sine', gain = 0.08, sweep = 0) {
  if (!ctx) return
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, ctx.currentTime)
  if (sweep) osc.frequency.exponentialRampToValueAtTime(sweep, ctx.currentTime + dur)
  g.gain.setValueAtTime(gain, ctx.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur)
  osc.connect(g).connect(ctx.destination)
  osc.start()
  osc.stop(ctx.currentTime + dur)
}

function noise(dur, gain = 0.1) {
  if (!ctx) return
  const len = ctx.sampleRate * dur
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = ctx.createBufferSource()
  src.buffer = buf
  const g = ctx.createGain()
  g.gain.value = gain
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 900
  src.connect(filter).connect(g).connect(ctx.destination)
  src.start()
}

export const sfx = {
  tick: () => tone(660, 0.06, 'triangle', 0.04),
  thunk: () => tone(220, 0.14, 'square', 0.09, 110),
  whoosh: () => tone(280, 0.3, 'sine', 0.05, 900),
  splash: () => noise(0.25, 0.12),
  snap: () => { tone(1200, 0.05, 'sawtooth', 0.1); tone(90, 0.25, 'sine', 0.12, 45) },
  chime: () => { tone(880, 0.3, 'sine', 0.06); setTimeout(() => tone(1318, 0.45, 'sine', 0.05), 110) }
}

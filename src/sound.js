/* ------------------------------------------------------------------ */
/*  sound.js: every sound is synthesised live with the Web Audio API   */
/*  (no mp3 files needed). Import { sfx, bgm, audio } where required.  */
/* ------------------------------------------------------------------ */
let ctx = null
let master, sfxBus, musicBus, musicIn
let muted = false
let musicLevel = 0.55
const lastPlayed = {}

const mtof = m => 440 * Math.pow(2, (m - 69) / 12)
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51]
const pick = arr => arr[Math.floor(Math.random() * arr.length)]
const allow = (name, ms) => {
  const n = performance.now()
  if (n - (lastPlayed[name] || 0) < ms) return false
  lastPlayed[name] = n
  return true
}

function ensure() {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 1
    const comp = ctx.createDynamicsCompressor()
    master.connect(comp)
    comp.connect(ctx.destination)

    sfxBus = ctx.createGain()
    sfxBus.gain.value = 0.7
    sfxBus.connect(master)

    musicBus = ctx.createGain()
    musicBus.gain.value = 0.0001
    musicBus.connect(master)

    // dreamy echo for the music-box notes and pads
    musicIn = ctx.createGain()
    musicIn.connect(musicBus)
    const dly = ctx.createDelay(1)
    dly.delayTime.value = 0.42
    const fb = ctx.createGain()
    fb.gain.value = 0.35
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 2400
    musicIn.connect(dly)
    dly.connect(lp)
    lp.connect(fb)
    fb.connect(dly)
    lp.connect(musicBus)

    // pause everything when the tab is hidden
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return
      if (document.hidden) ctx.suspend().catch(() => { })
      else ctx.resume().catch(() => { })
    })
  }
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => { })
  return ctx
}

const play = fn => {
  const c = ensure()
  if (!c || muted) return
  fn(c.currentTime)
}

function tone(freq, t, dur, o = {}) {
  const { type = 'sine', vol = 0.2, attack = 0.005, to, dest = sfxBus } = o
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g)
  g.connect(dest)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

let noiseBuf = null
function noiseBuffer() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return noiseBuf
}

function noise(t, dur, o = {}) {
  const { type = 'lowpass', freq = 1000, to, q = 1, vol = 0.3, attack = 0.003, dest = sfxBus } = o
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer()
  const f = ctx.createBiquadFilter()
  f.type = type
  f.Q.value = q
  f.frequency.setValueAtTime(freq, t)
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f)
  f.connect(g)
  g.connect(dest)
  src.start(t, Math.random())
  src.stop(t + dur + 0.05)
}

// a soft bell: fundamental + a couple of quiet overtones
function bell(freq, t, vol = 0.1, dur = 1.1, dest = sfxBus) {
  tone(freq, t, dur, { vol, dest })
  tone(freq * 2.01, t, dur * 0.5, { vol: vol * 0.3, dest })
  tone(freq * 3.0, t, dur * 0.25, { vol: vol * 0.1, dest })
}

/* ------------------------------------------------------------------ */
/*  Sound effects                                                      */
/* ------------------------------------------------------------------ */
let breathNode = null

export const sfx = {
  // tiny sparkle on every tap / click
  tap() {
    if (!allow('tap', 60)) return
    play(t => bell(pick(PENTA), t, 0.045, 0.6))
  },
  click() {
    play(t => {
      tone(620, t, 0.09, { type: 'triangle', vol: 0.08 })
      tone(930, t + 0.03, 0.1, { type: 'triangle', vol: 0.05 })
    })
  },
  whoosh() {
    if (!allow('whoosh', 200)) return
    play(t => noise(t, 0.5, { type: 'bandpass', freq: 300, to: 2600, q: 0.8, vol: 0.12, attack: 0.15 }))
  },
  chime() {
    play(t => [659.25, 783.99, 987.77, 1318.51].forEach((f, i) => bell(f, t + i * 0.09, 0.09, 1.3)))
  },
  unlock() {
    play(t => {
      ;[523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => bell(f, t + i * 0.1, 0.1, 1.6))
      noise(t, 0.6, { type: 'highpass', freq: 5000, vol: 0.04, attack: 0.2 })
    })
  },
  wrong() {
    play(t => {
      tone(220, t, 0.18, { type: 'triangle', vol: 0.12 })
      tone(165, t + 0.12, 0.26, { type: 'triangle', vol: 0.12 })
    })
  },
  // party-popper for confetti bursts
  confetti(count = 60) {
    if (!allow('confetti', 120)) return
    play(t => {
      const v = Math.min(1, count / 90)
      noise(t, 0.14, { type: 'highpass', freq: 1800, vol: 0.22 * v })
      tone(900, t, 0.18, { type: 'triangle', to: 300, vol: 0.1 * v })
      noise(t + 0.05, 0.5, { type: 'highpass', freq: 6000, vol: 0.05 * v, attack: 0.1 })
    })
  },
  // wind of the user's breath while holding the blow button
  breath(level) {
    if (level <= 0.02) {
      if (breathNode) {
        const old = breathNode
        breathNode = null
        old.g.gain.setTargetAtTime(0, ctx.currentTime, 0.06)
        setTimeout(() => { try { old.src.stop() } catch (e) { } }, 500)
      }
      return
    }
    const c = ensure()
    if (!c) return
    if (!breathNode) {
      const src = c.createBufferSource()
      src.buffer = noiseBuffer()
      src.loop = true
      const f = c.createBiquadFilter()
      f.type = 'bandpass'
      f.Q.value = 0.6
      f.frequency.value = 800
      const g = c.createGain()
      g.gain.value = 0
      src.connect(f)
      f.connect(g)
      g.connect(sfxBus)
      src.start()
      breathNode = { src, g, f }
    }
    breathNode.g.gain.setTargetAtTime(muted ? 0 : level * 0.28, c.currentTime, 0.05)
    breathNode.f.frequency.setTargetAtTime(700 + level * 900, c.currentTime, 0.08)
  },
  candleOut() {
    play(t => {
      noise(t, 0.2, { type: 'highpass', freq: 3000, vol: 0.16 })
      tone(320, t, 0.18, { to: 110, vol: 0.08 })
    })
  },
  wishDone() {
    play(t => {
      ;[523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => bell(f, t + i * 0.13, 0.09, 2))
      noise(t, 1.4, { type: 'highpass', freq: 6500, vol: 0.05, attack: 0.5 })
    })
  },
  // a wish travelling down from a star
  fall() {
    play(t => {
      tone(2400, t, 1.6, { to: 500, vol: 0.04, attack: 0.05 })
      noise(t, 1.6, { type: 'bandpass', freq: 5000, to: 1200, q: 2, vol: 0.03, attack: 0.2 })
    })
  },
  star() {
    play(t => {
      bell(1318.51, t, 0.09, 1.6)
      bell(1975.53, t + 0.12, 0.06, 1.6)
    })
  },
  envelope() {
    play(t => {
      for (let i = 0; i < 5; i++) {
        noise(t + i * 0.18, 0.12, { type: 'bandpass', freq: 2500 + i * 300, q: 0.7, vol: 0.12 })
      }
      ;[783.99, 987.77, 1318.51].forEach((f, i) => bell(f, t + 1 + i * 0.12, 0.08, 1.6))
    })
  },
  // rocket whistle
  launch() {
    if (!allow('launch', 160)) return
    play(t => {
      tone(320, t, 0.75, { to: 1300, vol: 0.03, attack: 0.05 })
      noise(t, 0.7, { type: 'bandpass', freq: 800, to: 3000, q: 1, vol: 0.03, attack: 0.1 })
    })
  },
  // firework boom + crackle
  boom(power = 1) {
    if (!allow('boom', 90)) return
    play(t => {
      noise(t, 0.9, { type: 'lowpass', freq: 1100, to: 120, vol: 0.2 * power })
      tone(130, t, 0.5, { to: 38, vol: 0.2 * power })
      for (let i = 0; i < 6; i++) {
        noise(t + 0.12 + Math.random() * 0.7, 0.04, { type: 'highpass', freq: 4000, vol: 0.05 })
      }
    })
  },
  balloon() {
    play(t => {
      noise(t, 0.09, { type: 'bandpass', freq: 1600, q: 0.5, vol: 0.4, attack: 0.001 })
      tone(220, t, 0.12, { to: 60, vol: 0.12 })
    })
  }
}

/* ------------------------------------------------------------------ */
/*  Background music: a gentle, endless music-box lullaby (C major)    */
/* ------------------------------------------------------------------ */
const BAR = 3.6
const CHORDS = [
  { bass: 48, pad: [60, 64, 67, 71], arp: [60, 64, 67, 71, 72, 76] }, // Cmaj7
  { bass: 45, pad: [57, 60, 64, 67], arp: [57, 60, 64, 67, 69, 72] }, // Am7
  { bass: 41, pad: [53, 57, 60, 64], arp: [57, 60, 64, 65, 69, 72] }, // Fmaj7
  { bass: 43, pad: [55, 59, 62, 69], arp: [59, 62, 67, 69, 71, 74] }  // G add9
]
const PATTERNS = [[0, 2, 3, 2, 4, 3, 2, 1], [0, 1, 2, 3, 5, 3, 2, 1]]
let bgmOn = false
let bgmTimer = null
let nextBar = 0
let barIdx = 0

function playBar(t, idx) {
  const ch = CHORDS[idx % CHORDS.length]
  ch.pad.forEach(m => tone(mtof(m - 12), t, BAR + 0.8, { type: 'triangle', vol: 0.035, attack: 1.0, dest: musicIn }))
  tone(mtof(ch.bass), t, BAR * 0.9, { vol: 0.09, attack: 0.03, dest: musicBus })
  const pat = PATTERNS[(idx >> 2) & 1]
  pat.forEach((p, k) => {
    const nt = t + k * (BAR / 8)
    const v = 0.05 + Math.random() * 0.02
    const f = mtof(ch.arp[p])
    tone(f, nt, 1.6, { vol: v, dest: musicIn })
    tone(f * 2, nt, 0.6, { vol: v * 0.25, dest: musicIn })
  })
}

function pump() {
  if (!ctx || ctx.state !== 'running') {
    if (ctx) nextBar = Math.max(nextBar, ctx.currentTime)
    return
  }
  while (nextBar < ctx.currentTime + 3) {
    playBar(nextBar, barIdx++)
    nextBar += BAR
  }
}

export const bgm = {
  start() {
    const c = ensure()
    if (!c || bgmOn) return
    bgmOn = true
    nextBar = c.currentTime + 0.3
    musicBus.gain.cancelScheduledValues(c.currentTime)
    musicBus.gain.setValueAtTime(0.0001, c.currentTime)
    musicBus.gain.linearRampToValueAtTime(musicLevel, c.currentTime + 4)
    pump()
    bgmTimer = setInterval(pump, 500)
  },
  stop() {
    if (!ctx || !bgmOn) return
    bgmOn = false
    clearInterval(bgmTimer)
    musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4)
  },
  // lower the music while the microphone is listening, so it can't trigger the blow detector
  duck(on) {
    musicLevel = on ? 0.06 : 0.55
    if (ctx && bgmOn) musicBus.gain.setTargetAtTime(musicLevel, ctx.currentTime, 0.4)
  }
}

export const audio = {
  setMuted(m) {
    muted = m
    if (master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05)
  },
  isMuted: () => muted
}

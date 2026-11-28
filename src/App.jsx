import React, { useEffect, useRef, useState } from 'react'
import { sfx, bgm, audio } from './sound'

/* ------------------------------------------------------------------ */
/*  EDIT YOUR WORDS HERE                                               */
/* ------------------------------------------------------------------ */
const scenes = ['welcome', 'cake', 'little-things', 'hope', 'letter', 'finale']

const compliments = [
  ['Your smile', 'Your smile is like golden sunshine breaking through the clouds, lighting up your entire face and making the world feel a little more beautiful.'],
  ['Your presence', 'Your presence is like a gentle breeze on a warm day, making everything feel lighter, calmer, and a little more beautiful.'],
  ['Your worth', 'Do not cry over small things, and do not say you are not enough. You are far more than you think, and the world is lucky to have you in it.'],
  ['Your eyes', 'Your eyes are like little stars on a quiet night, holding a beauty that is impossible not to adore, and I hope they always shine with happiness.']
]

const hopes = [
  'May your career blossom into everything you have worked for, taking you further than you ever imagined and giving you countless reasons to be proud of yourself.',
  'May life become your favourite adventure, filled with beautiful places, unexpected journeys, new experiences, and memories you wish you could relive.',
  'May every wish you hold close to your heart, even the ones you have never spoken aloud, find its way into your reality.',
  'May your days never lack excitement, your nights never lack laughter, and your life always have something wonderful waiting just around the corner.',
  'And through every season of life, may you keep that beautiful smile, find happiness in the little things, and live a life that feels even more beautiful than the one you once dreamed of.'
];

const letter = [
  'Dear Uma,',
  'Some people make the world feel a little warmer without even trying. I hope you know that your presence, your smile, and the person you are mean more than you realise.',
  'You deserve days that are kind to your heart, dreams that grow bigger than your fears, and people who appreciate the wonderful person you are.',
  'Never forget how precious your own little light is. Keep shining in your own way.',
  'And hey, let’s not make our conversations such a rare occasion! A few more texts, random calls, and little catch-ups would make things even more good, wouldn’t they? 😂😂 Hope we get to do that more often in the days ahead! 🤞😊',
  'With warm wishes, always. ♡'
];
const HOPE_MS = 14000 // how long each hope stays on screen (slower = bigger number)
const SKY = [[10, 55], [22, 22], [34, 62], [46, 18], [58, 58], [70, 24], [81, 64], [91, 28], [50, 40]] // star positions (% of sky), one per wish
/* ------------------------------------------------------------------ */
/*  Small helpers                                                      */
/* ------------------------------------------------------------------ */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const U = n => `calc(var(--u) * ${n})` // cake-stage unit: 1 unit = 1/360 of the stage width

/* Stardust that follows the finger / cursor, and a burst on every tap. */
function useStardust() {
  const rootRef = useRef(null)
  useEffect(() => {
    const root = rootRef.current
    if (!root || reducedMotion()) return
    const glyphs = ['✦', '✧', '♡', '·', '✶']
    const tints = ['#ffe6a8', '#f4c8e2', '#d7b9ee', '#ffffff']
    const spawn = (x, y, n, spread, big) => {
      for (let i = 0; i < n; i++) {
        const el = document.createElement('span')
        el.className = 'spark'
        el.textContent = glyphs[Math.floor(Math.random() * glyphs.length)]
        el.style.left = x + 'px'
        el.style.top = y + 'px'
        el.style.color = tints[Math.floor(Math.random() * tints.length)]
        el.style.setProperty('--dx', (Math.random() - 0.5) * spread * 2 + 'px')
        el.style.setProperty('--dy', (big ? -20 - Math.random() * 70 : 14 + Math.random() * 26) + 'px')
        el.style.setProperty('--s', (big ? 1 + Math.random() : 0.6 + Math.random() * 0.7).toFixed(2))
        root.appendChild(el)
        setTimeout(() => el.remove(), 1400)
      }
    }
    let last = 0
    const move = e => {
      const now = performance.now()
      if (now - last < 55) return
      last = now
      spawn(e.clientX, e.clientY, 1, 14, false)
    }
    const down = e => {
      sfx.tap() // 🔊 sparkle on every tap
      spawn(e.clientX, e.clientY, 9, 60, true)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', down)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
    }
  }, [])
  return rootRef
}

/* Full-screen confetti. Call fireRef.current(x, y, count, power). */
function Confetti({ fireRef }) {
  const canvasRef = useRef(null)
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let w = 0, h = 0, raf = 0
    const parts = []
    const colors = ['#ffdf8b', '#ff8bc7', '#8be9ff', '#c6a0ff', '#a7ffcb', '#fff4e6', '#ff9d78']
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth; h = window.innerHeight
      canvas.width = w * dpr; canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)
    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]
        p.vy += 0.26; p.vx *= 0.99; p.vy *= 0.992
        p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 0.0055
        if (p.y > h + 30 || p.life <= 0) { parts.splice(i, 1); continue }
        ctx.save()
        ctx.globalAlpha = clamp(p.life * 1.6)
        ctx.translate(p.x, p.y); ctx.rotate(p.rot)
        ctx.fillStyle = p.color
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill() }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2) * 0.8 + 0.2))
        ctx.restore()
      }
      if (parts.length) raf = requestAnimationFrame(tick)
      else { raf = 0; ctx.clearRect(0, 0, w, h) }
    }
    fireRef.current = (x, y, count = 90, power = 1) => {
      sfx.confetti(count) // 🔊 party popper
      for (let i = 0; i < count; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.15
        const sp = (4 + Math.random() * 9) * power
        parts.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
          w: 5 + Math.random() * 6, h: 4 + Math.random() * 6, life: 1,
          color: colors[Math.floor(Math.random() * colors.length)], round: Math.random() < 0.25
        })
      }
      if (!raf) raf = requestAnimationFrame(tick)
    }
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); fireRef.current = null }
  }, [fireRef])
  return <canvas className="confetti" ref={canvasRef} aria-hidden="true" />
}

/* ------------------------------------------------------------------ */
/*  Background                                                         */
/* ------------------------------------------------------------------ */
function Stars() {
  return <div className="stars" aria-hidden="true">
    {Array.from({ length: 75 }, (_, i) => <i key={i} style={{
      left: `${(i * 37.7) % 100}%`, top: `${(i * 61.3) % 100}%`,
      animationDelay: `${(i % 9) * -0.7}s`, opacity: 0.25 + (i % 5) * 0.13
    }} />)}
    <b className="shoot s1" /><b className="shoot s2" /><b className="shoot s3" />
  </div>
}

/* ------------------------------------------------------------------ */
/*  Fireworks (tap anywhere on the finale to launch one)               */
/* ------------------------------------------------------------------ */
function Fireworks({ launchRef }) {
  const canvasRef = useRef(null)
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let width, height, raf, lastLaunch = 0
    const rockets = [], particles = []
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth; height = canvas.clientHeight
      canvas.width = width * dpr; canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)
    const colors = ['#ffdf8b', '#ff8bc7', '#8be9ff', '#c6a0ff', '#a7ffcb', '#fff4e6', '#ff9d78']
    const burst = (x, y, color, power = 1) => {
      sfx.boom(power) // 🔊 firework boom
      const count = 75 + Math.floor(Math.random() * 55)
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + Math.random() * 0.12
        const speed = (1.3 + Math.random() * 4.2) * power
        particles.push({
          x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: 65 + Math.random() * 45, max: 110, color, size: 1 + Math.random() * 2.1,
          sparkle: Math.random() > 0.72
        })
      }
      for (let i = 0; i < 28; i++) {
        const a = Math.PI * 2 * i / 28
        particles.push({
          x, y, vx: Math.cos(a) * (1.1 + Math.random()), vy: Math.sin(a) * (1.1 + Math.random()),
          life: 35, max: 35, color: '#fff9e9', size: 2.2, sparkle: true
        })
      }
    }
    const launch = (tx, ty) => {
      sfx.launch() // 🔊 rocket whistle
      const x = tx != null ? tx + (Math.random() - 0.5) * 40 : width * (0.12 + Math.random() * 0.76)
      const targetY = ty != null ? ty : height * (0.12 + Math.random() * 0.48)
      const frames = Math.max(20, (height - targetY) / 7)
      rockets.push({
        x, y: height + 5, vx: tx != null ? (tx - x) / frames : (Math.random() - 0.5) * 1.4,
        vy: -(6 + Math.random() * 3.5), targetY, color: colors[Math.floor(Math.random() * colors.length)],
        trail: []
      })
    }
    // Called from the page when somebody taps the sky.
    launchRef.current = (clientX, clientY) => {
      const r = canvas.getBoundingClientRect()
      launch(clientX - r.left, clientY - r.top)
    }
    let frame = 0
    const draw = time => {
      frame++
      ctx.fillStyle = 'rgba(5, 7, 24, 0.22)'
      ctx.fillRect(0, 0, width, height)
      if (time - lastLaunch > (frame < 150 ? 420 : 250 + Math.random() * 330)) {
        launch()
        if (frame > 170 && Math.random() > 0.38) launch()
        lastLaunch = time
      }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]
        r.trail.push({ x: r.x, y: r.y })
        if (r.trail.length > 10) r.trail.shift()
        r.x += r.vx; r.y += r.vy; r.vy += 0.045
        r.trail.forEach((p, j) => {
          ctx.globalAlpha = j / r.trail.length
          ctx.fillStyle = r.color; ctx.beginPath()
          ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2); ctx.fill()
        })
        ctx.globalAlpha = 1
        ctx.shadowBlur = 18; ctx.shadowColor = r.color
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(r.x, r.y, 2.3, 0, Math.PI * 2); ctx.fill()
        ctx.shadowBlur = 0
        if (r.y <= r.targetY || r.vy >= -0.3) {
          burst(r.x, r.y, r.color, 0.85 + Math.random() * 0.5)
          rockets.splice(i, 1)
        }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.x += p.vx; p.y += p.vy; p.vx *= 0.986; p.vy = p.vy * 0.986 + 0.035
        p.life--
        const alpha = Math.max(0, p.life / p.max)
        ctx.globalAlpha = alpha
        ctx.fillStyle = p.color
        ctx.shadowBlur = p.sparkle ? 12 : 5; ctx.shadowColor = p.color
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.sparkle ? (0.65 + Math.random() * 0.6) : 1), 0, Math.PI * 2); ctx.fill()
        if (p.sparkle && Math.random() > 0.94) {
          ctx.strokeStyle = p.color; ctx.lineWidth = 0.8
          ctx.beginPath(); ctx.moveTo(p.x - 4, p.y); ctx.lineTo(p.x + 4, p.y)
          ctx.moveTo(p.x, p.y - 4); ctx.lineTo(p.x, p.y + 4); ctx.stroke()
        }
        if (p.life <= 0) particles.splice(i, 1)
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0
      raf = requestAnimationFrame(draw)
    }
    ctx.fillStyle = '#050718'; ctx.fillRect(0, 0, width, height)
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); launchRef.current = null }
  }, [launchRef])
  return <canvas className="fireworks" ref={canvasRef} aria-label="Animated colourful fireworks in the night sky" />
}

/* ------------------------------------------------------------------ */
/*  Cake scene: blow the candles (mic or button), then cut the cake    */
/* ------------------------------------------------------------------ */
const CANDLES = [
  { x: 136, y: 103 }, { x: 158, y: 106 }, { x: 180, y: 108 }, { x: 202, y: 106 }, { x: 224, y: 103 }
]
const BLOW_ORDER = [2, 1, 3, 0, 4] // the order in which the candles give up
const CUT_X = 235                  // where the knife goes (stage units)
const TIP0 = 84                    // knife tip: start
const TIP1 = 258                   // knife tip: bottom of the cake

// Frosting with drips along the front edge of an elliptical top.
function frostingPath(cx, cy, rx, ry, n, depths) {
  const x0 = cx - rx, x1 = cx + rx
  const yAt = x => cy + ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2))
  const w = (x1 - x0) / n
  const f = v => v.toFixed(1)
  let d = `M${x0} ${cy}`
  for (let i = 0; i < n; i++) {
    const xa = x0 + i * w + w * 0.12, xb = x0 + (i + 1) * w - w * 0.12
    const dep = depths[i % depths.length]
    d += ` L${f(xa)} ${f(yAt(xa))} C${f(xa)} ${f(yAt(xa) + dep)} ${f(xb)} ${f(yAt(xb) + dep)} ${f(xb)} ${f(yAt(xb))}`
  }
  return d + ` L${x1} ${cy} A${rx} ${ry} 0 0 0 ${x0} ${cy} Z`
}
const TOP_FROSTING = frostingPath(180, 106, 85, 14, 8, [16, 26, 14, 22, 18, 28, 15, 24])
const BOTTOM_FROSTING = frostingPath(180, 172, 130, 20, 12, [12, 22, 14, 26, 16, 20, 12, 24, 15, 22, 13, 18])
const PEARLS = Array.from({ length: 17 }, (_, i) => {
  const x = 62 + i * 14.75
  return [x, 238 + 20 * Math.sqrt(Math.max(0, 1 - ((x - 180) / 130) ** 2)) - 7]
})

function Berry({ x, y }) {
  return <g transform={`translate(${x} ${y})`}>
    <circle r="7" fill="#e0345f" /><circle r="7" fill="url(#gShine)" />
    <path d="M-4.5 -6 L0 -9.5 L4.5 -6 L0 -4Z" fill="#5fae6b" />
    <circle cx="-2.5" cy="-1" r=".9" fill="#ffd6df" /><circle cx="2" cy="1" r=".9" fill="#ffd6df" /><circle cx="-.5" cy="3.2" r=".9" fill="#ffd6df" />
  </g>
}

function Flame() {
  return <svg viewBox="0 0 20 40" className="flame-svg" aria-hidden="true">
    <path d="M10 0 C13 9 20 17 20 26 A10 13 0 0 1 0 26 C0 17 7 9 10 0Z" fill="url(#gFlame)" />
    <ellipse cx="10" cy="31" rx="4.2" ry="6" fill="url(#gFlameCore)" />
  </svg>
}


function CakeScene({ onNext }) {
  const [lit, setLit] = useState(CANDLES.map(() => true))
  const [micState, setMicState] = useState('off')
  const stageRef = useRef(null)
  const meterRef = useRef(null)
  const litRef = useRef(CANDLES.map(() => true))
  const holdRef = useRef({ on: false, t0: 0 })
  const autoUntil = useRef(0)
  const micRef = useRef(null)
  const timers = useRef([])


  const stopMic = () => {
    const m = micRef.current
    micRef.current = null

    if (m) {
      m.stream.getTracks().forEach(t => t.stop())
      if (m.ctx.state !== 'closed') m.ctx.close().catch(() => { })
    }

    bgm.duck(false) // 🔊 bring the music back
    setMicState('off')
  }

  async function enableMic() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      })

      const AC = window.AudioContext || window.webkitAudioContext
      const ctx = new AC()

      if (ctx.state === 'suspended') await ctx.resume()

      const an = ctx.createAnalyser()
      an.fftSize = 1024
      ctx.createMediaStreamSource(stream).connect(an)

      micRef.current = {
        stream,
        ctx,
        an,
        buf: new Float32Array(an.fftSize),
        base: 0,
        t0: performance.now()
      }

      bgm.duck(true) // 🔊 quiet the music so it can't trigger the mic
      setMicState('on')
    } catch (err) {
      setMicState('denied')
    }
  }

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    let raf
    let last = performance.now()
    let strength = 0
    let acc = 0
    let meter = 0

    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      let micLevel = 0
      const m = micRef.current

      if (m) {
        m.an.getFloatTimeDomainData(m.buf)

        let s = 0
        for (let i = 0; i < m.buf.length; i++) {
          s += m.buf[i] * m.buf[i]
        }

        const rms = Math.sqrt(s / m.buf.length)

        if (now - m.t0 < 700) {
          m.base = Math.max(m.base, rms)
        } else {
          micLevel = clamp((rms - m.base - 0.05) / 0.14)
        }

        meter += (micLevel - meter) * 0.4

        if (meterRef.current) {
          meterRef.current.style.transform = `scaleX(${meter.toFixed(3)})`
        }
      }

      const hold = holdRef.current.on || now < autoUntil.current
      const target = Math.max(hold ? 1 : 0, micLevel)

      strength += (target - strength) *
        Math.min(1, dt * (target > strength ? 8 : 3.5))

      // 🔊 wind sound only for the button (not the mic, to avoid feedback)
      sfx.breath(hold ? strength : 0)

      if (strength > 0.3) {
        acc += strength * dt
      } else {
        acc = Math.max(0, acc - dt * 0.6)
      }

      let changed = false

      BLOW_ORDER.forEach((ci, k) => {
        if (litRef.current[ci] && acc > 0.28 + k * 0.24) {
          litRef.current[ci] = false
          changed = true
          sfx.candleOut() // 🔊 puff
        }
      })

      if (changed) {
        setLit([...litRef.current])

        if (!litRef.current.some(Boolean)) {
          sfx.breath(0)
          sfx.wishDone() // 🔊 magical wish chime
          stage.style.setProperty('--blow', '0')
          stopMic()

          timers.current.push(
            setTimeout(onNext, 2200)
          )

          return
        }
      }

      stage.style.setProperty('--blow', strength.toFixed(3))
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)

    return () => cancelAnimationFrame(raf)
  }, [onNext])

  useEffect(() => () => {
    timers.current.forEach(clearTimeout)
    sfx.breath(0)
    bgm.duck(false)

    const m = micRef.current

    if (m) {
      m.stream.getTracks().forEach(t => t.stop())
      m.ctx.close().catch(() => { })
    }
  }, [])

  const startHold = () => {
    holdRef.current = {
      on: true,
      t0: performance.now()
    }
  }

  const endHold = () => {
    if (!holdRef.current.on) return

    holdRef.current.on = false

    if (performance.now() - holdRef.current.t0 < 300) {
      autoUntil.current = performance.now() + 1500
    }
  }

  const holdKeys = {
    onKeyDown: e => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault()
        startHold()
      }
    },
    onKeyUp: e => {
      if (e.key === ' ' || e.key === 'Enter') endHold()
    }
  }

  const litCount = lit.filter(Boolean).length
  const light = litCount / CANDLES.length

  return (
    <section className="scene-content cake-scene">
      <p className="eyebrow">MAKE A LITTLE WISH</p>

      <h2>
        One more year of <em>beautiful possibilities.</em>
      </h2>

      <div className="cake-room wish">
        <div
          className="cake-warm"
          style={{ opacity: light }}
        />

        <div
          className="cake-stage"
          ref={stageRef}
          style={{ '--lit': light }}
        >
          <svg
            className="cake-svg"
            viewBox="0 0 360 300"
            role="img"
            aria-label="A birthday cake with candles"
          >
            <defs>
              <linearGradient id="gBottom" x1="0" x2="1">
                <stop offset="0" stopColor="#8f5fa3" />
                <stop offset=".48" stopColor="#e8b3d2" />
                <stop offset="1" stopColor="#9a68ad" />
              </linearGradient>

              <linearGradient id="gTop" x1="0" x2="1">
                <stop offset="0" stopColor="#a478bb" />
                <stop offset=".5" stopColor="#f2c9df" />
                <stop offset="1" stopColor="#a478bb" />
              </linearGradient>

              <linearGradient id="gPlate" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f7d8ed" />
                <stop offset="1" stopColor="#9c83b9" />
              </linearGradient>

              <radialGradient id="gShine" cx=".3" cy=".3" r=".7">
                <stop offset="0" stopColor="#fff" stopOpacity=".55" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </radialGradient>

              <radialGradient id="gFlame" cx=".5" cy=".72" r=".62">
                <stop offset="0" stopColor="#fffbe0" />
                <stop offset=".35" stopColor="#ffe08a" />
                <stop offset=".7" stopColor="#ffa43a" />
                <stop offset="1" stopColor="#ff6a1f" stopOpacity=".85" />
              </radialGradient>

              <radialGradient id="gFlameCore" cx=".5" cy=".5" r=".5">
                <stop offset="0" stopColor="#6fa8ff" stopOpacity=".9" />
                <stop offset="1" stopColor="#6fa8ff" stopOpacity="0" />
              </radialGradient>

              <g id="cake-body">
                <path d="M50 172 L50 238 A130 20 0 0 0 310 238 L310 172 Z" fill="url(#gBottom)" />

                <path d="M50 206 A130 20 0 0 0 310 206" fill="none" stroke="rgba(255,255,255,.32)" strokeWidth="3" />

                <path d={BOTTOM_FROSTING} fill="#ffe6f1" stroke="#e8b9d3" strokeWidth=".8" />

                {PEARLS.map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r="3.4" fill="#fff6fb" />
                ))}

                <path d="M95 106 L95 172 A85 14 0 0 0 265 172 L265 106 Z" fill="url(#gTop)" />

                <path d="M95 138 A85 14 0 0 0 265 138" fill="none" stroke="rgba(255,255,255,.34)" strokeWidth="3" />

                <path d={TOP_FROSTING} fill="#ffe6f1" stroke="#e8b9d3" strokeWidth=".8" />

                {/* <text x="180" y="160" textAnchor="middle" fontSize="8.5" letterSpacing="3" fill="#fff4e9">
                  HAPPY BIRTHDAY
                </text>

                <text x="180" y="232" textAnchor="middle" fontSize="30" fill="#fff8f0">
                  Uma
                </text>

                <text x="180" y="248" textAnchor="middle" fontSize="9" fill="#ffe3f1">
                  {'♡ ♡ ♡'}
                </text> */}

                <Berry x={72} y={177} />
                <Berry x={88} y={183} />
                <Berry x={274} y={184} />
                <Berry x={292} y={178} />
              </g>
            </defs>

            <ellipse cx="180" cy="266" rx="160" ry="14" fill="rgba(0,0,0,.35)" />
            <ellipse cx="180" cy="246" rx="162" ry="26" fill="url(#gPlate)" />
            <ellipse cx="180" cy="243" rx="140" ry="20" fill="rgba(255,255,255,.12)" />

            <use href="#cake-body" />
          </svg>

          {CANDLES.map((c, i) => (
            <div
              key={i}
              className={`candle ${lit[i] ? 'lit' : 'out'}`}
              style={{
                '--i': i,
                left: U(c.x - 3.5),
                top: U(c.y - 38)
              }}
            >
              <span className="wax" />

              <span className={`flame-wrap ${lit[i] ? '' : 'out'}`}>
                <span className="flame">
                  <Flame />
                </span>
              </span>

              {!lit[i] && (
                <>
                  <span className="ember" />
                  <span className="smoke">
                    <b /><b /><b />
                  </span>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      <p className="subcopy cake-copy">
        {litCount > 0
          ? 'Close your eyes, make a wish — then blow out every candle.'
          : 'Your wish is on its way ✨'}
      </p>

      <div className="cake-actions">
        {litCount > 0 && (
          <div className="blow-ui">
            <button
              className="primary blow-btn"
              aria-label="Hold to blow out the candles"
              onPointerDown={startHold}
              onPointerUp={endHold}
              onPointerLeave={endHold}
              onPointerCancel={endHold}
              onContextMenu={e => e.preventDefault()}
              {...holdKeys}
            >
              Hold to blow 💨
            </button>

            <button
              className="ghost"
              onClick={micState === 'on' ? stopMic : enableMic}
            >
              {micState === 'on'
                ? '🎤 Mic is listening — blow now!'
                : '🎤 Blow into your mic instead'}
            </button>

            {micState === 'on' && (
              <div className="meter" aria-hidden="true">
                <i ref={meterRef} />
              </div>
            )}

            {micState === 'denied' && (
              <p className="status">
                The mic isn't available here — just hold the button instead 💨
              </p>
            )}
          </div>
        )}
      </div>

      <Confetti fireRef={{ current: null }} />
    </section>
  )
}

/* ------------------------------------------------------------------ */
/*  Letter                                                             */
/* ------------------------------------------------------------------ */
function LetterCard({ onClose }) {
  return <article className="letter-card">
    {letter.map((line, i) => (
      <p key={i} className={i === 0 ? 'greet' : i === letter.length - 1 ? 'sign' : ''} style={{ animationDelay: `${0.35 + i * 1.15}s` }}>{line}</p>
    ))}
    {onClose && <button className="ghost letter-close" onClick={onClose}>Close</button>}
  </article>
}

function Glow({ text, start = 0 }) {
  let n = 0
  return text.split(' ').map((word, wi) => (
    <span key={wi} className="word-nb">
      {[...word].map(ch => <span key={n} className="ch" style={{ animationDelay: `${start + (n++) * 0.07}s` }}>{ch}</span>)}
      {wi < text.split(' ').length - 1 && ' '}
    </span>
  ))
}

const BALLOONS = [
  { l: 3, c: '#ff8bc7', d: 0, t: 16 }, { l: 11, c: '#c6a0ff', d: 3, t: 19 }, { l: 19, c: '#ffdf8b', d: 7, t: 15 },
  { l: 80, c: '#8be9ff', d: 2, t: 18 }, { l: 88, c: '#ff9d78', d: 6, t: 17 }, { l: 95, c: '#a7ffcb', d: 10, t: 20 }
]

/* ------------------------------------------------------------------ */
/*  App                                                                */
/* ------------------------------------------------------------------ */
export default function App() {
  const [scene, setScene] = useState('welcome')
  const [unlocked, setUnlocked] = useState(false)
  const [pass, setPass] = useState('')
  const [wrong, setWrong] = useState(false)
  const [muted, setMuted] = useState(false)

  const toggleSound = () => {
    const m = !muted
    audio.setMuted(m)
    setMuted(m)
  }

  const handleLogin = e => {
    e.preventDefault()
    if (pass.trim() === '29112004') {
      sfx.unlock()  // 🔊 unlock chime
      bgm.start()   // 🎵 background music starts here (needs this tap to be allowed)
      if (confettiRef.current) {
        confettiRef.current(window.innerWidth / 2, window.innerHeight * 0.45, 90, 1)
      }
      setUnlocked(true)
    } else {
      sfx.wrong()
      setWrong(true)
      setPass('')
      timers.current.push(setTimeout(() => setWrong(false), 600))
    }
  }

  const [hopeIndex, setHopeIndex] = useState(0)
  const [hopeDone, setHopeDone] = useState(false)
  const [letterStage, setLetterStage] = useState('closed') // closed | opening | read
  const [letterModal, setLetterModal] = useState(false)
  const [popped, setPopped] = useState({})
  const [openCard, setOpenCard] = useState(null)
  const [spinning, setSpinning] = useState(null)
  const [seen, setSeen] = useState({})
  const closeCard = () => { sfx.click(); setOpenCard(null) }

  const revealCard = (i, e) => {
    if (spinning !== null) return
    sfx.whoosh()
    const r = e.currentTarget.getBoundingClientRect()
    setSpinning(i)
    if (confettiRef.current) confettiRef.current(r.left + r.width / 2, r.top + r.height / 2, 40, 0.7)
    timers.current.push(setTimeout(() => {
      setSpinning(null)
      setOpenCard(i)
      setSeen(s => ({ ...s, [i]: true }))
      sfx.chime()
      if (confettiRef.current) confettiRef.current(window.innerWidth / 2, window.innerHeight * 0.55, 120, 1.2)
    }, 650))
  }

  useEffect(() => {
    if (openCard === null) return
    const onKey = e => { if (e.key === 'Escape') setOpenCard(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openCard])
  const dustRef = useStardust()
  const launchRef = useRef(null)
  const confettiRef = useRef(null)
  const wishRef = useRef(null)
  const timers = useRef([])

  const next = () => { sfx.whoosh(); setScene(s => scenes[Math.min(scenes.indexOf(s) + 1, scenes.length - 1)]) }
  const back = () => { sfx.whoosh(); setScene(s => scenes[Math.max(scenes.indexOf(s) - 1, 0)]) }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // Hope messages: gentle, slow, and you can steer them yourself.
  // restart whenever she enters this page
  useEffect(() => {
    if (scene !== 'hope') return
    setHopeIndex(0)
    setHopeDone(false)
  }, [scene])

  // one wish at a time; after the last one, unlock the next page

  useEffect(() => {
    if (scene !== 'hope') return
    sfx.fall() // 🔊 a wish falling from a star
    const last = hopeIndex === hopes.length - 1
    const advance = setTimeout(() => {
      if (last) setHopeDone(true)
      else setHopeIndex(i => i + 1)
    }, last ? 7500 : HOPE_MS)

    const puff = setTimeout(() => {
      sfx.star() // 🔊 the wish lands
      if (!wishRef.current || !confettiRef.current) return
      const r = wishRef.current.getBoundingClientRect()
      confettiRef.current(r.left + r.width / 2, r.top + 10, 30, 0.6)
    }, 2000)
    return () => { clearTimeout(advance); clearTimeout(puff) }
  }, [scene, hopeIndex])

  // all wishes delivered
  useEffect(() => {
    if (hopeDone) sfx.wishDone()
  }, [hopeDone])

  useEffect(() => {
    if (!letterModal) return
    const onKey = e => { if (e.key === 'Escape') setLetterModal(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [letterModal])

  const openLetter = () => {
    if (letterStage !== 'closed') return
    sfx.envelope()
    setLetterStage('opening')
    timers.current.push(setTimeout(() => setLetterStage('read'), 1700))
  }

  const popBalloon = (i, e) => {
    sfx.balloon()
    const r = e.currentTarget.getBoundingClientRect()
    if (confettiRef.current) confettiRef.current(r.left + r.width / 2, r.top + r.height / 2, 60, 0.9)
    setPopped(s => ({ ...s, [i]: true }))
    timers.current.push(setTimeout(() => setPopped(s => ({ ...s, [i]: false })), 5000))
  }

  const tiltMove = e => {
    const el = e.currentTarget, r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    el.style.setProperty('--ry', ((x - 0.5) * 14).toFixed(1) + 'deg')
    el.style.setProperty('--rx', ((0.5 - y) * 14).toFixed(1) + 'deg')
    el.style.setProperty('--px', (x * 100).toFixed(0) + '%')
    el.style.setProperty('--py', (y * 100).toFixed(0) + '%')
  }
  const tiltLeave = e => {
    const el = e.currentTarget
    el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg')
  }
  const glowFollow = e => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%')
    e.currentTarget.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%')
  }

  return <main className={`app scene-${scene}`} onPointerMove={glowFollow}>
    <Stars />
    <div className="ambient-glow" />
    <div className="stardust" ref={dustRef} aria-hidden="true" />
    <header className="topline"><span>{'✦'} A LITTLE UNIVERSE</span><span>29 · 11 · 2026</span></header>

    {unlocked && (
      <button className="sound-toggle" onClick={toggleSound} aria-label={muted ? 'Unmute sound' : 'Mute sound'}>
        {muted ? '🔇' : '🔊'}
      </button>
    )}

    {!unlocked ? (
      <section className="scene-content lock-scene">
        <div className="moon">{'☾'}</div>
        <p className="eyebrow reveal">A LITTLE SOMETHING, JUST FOR YOU</p>
        <h1 className="hero-title reveal delay-1">Enter the passkey<br /><em>to open your universe.</em></h1>
        <form className={`lock-form ${wrong ? 'shake' : ''}`} onSubmit={handleLogin}>
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            placeholder="DDMMYYYY"
            aria-label="Enter password"
            value={pass}
            onChange={e => setPass(e.target.value)}
            autoFocus
          />
          <button type="submit" className="primary">Unlock <span>{'↗'}</span></button>
        </form>
        {wrong && <p className="status lock-error">That passkey didn't match — try again.</p>}
      </section>
    ) : (
      <>
        {scene === 'welcome' && <section className="scene-content welcome">
          <div className="moon">{'☾'}</div>
          <p className="eyebrow reveal">A LITTLE SOMETHING, JUST FOR YOU</p>
          <h1 className="hero-title reveal delay-1">Some days deserve<br /><em>their own universe.</em></h1>
          <p className="subcopy reveal delay-2">And today, this little universe is all yours, Uma.</p>
          <button className="primary reveal delay-3" onClick={next}>Step into your day <span>{'↗'}</span></button>
          <div className="hint">MOVE YOUR CURSOR {'·'} TAP THE SKY {'·'} TAKE YOUR TIME</div>
        </section>}

        {scene === 'cake' && <CakeScene onNext={next} />}

        {scene === 'little-things' && <section className="scene-content wide">
          <p className="eyebrow">A FEW THINGS WORTH CELEBRATING</p><h2>The little things make <em>you, you.</em></h2>
          <div className="compliment-grid">{compliments.map((c, i) => (
            <button
              key={c[0]}
              className={`compliment gift ${spinning === i ? 'spinning' : ''} ${seen[i] ? 'seen' : ''}`}
              style={{ animationDelay: `${i * 0.16}s` }}
              aria-label={`Reveal: ${c[0]}`}
              onClick={e => revealCard(i, e)}
              onPointerMove={tiltMove}
              onPointerLeave={tiltLeave}
            >
              <span className="gift-inner">
                <span className="sparkle-icon">{['✧', '♡', '☼', '✿'][i]}</span>
                <h3>{c[0]}</h3>
                <small className="reveal-hint">{seen[i] ? 'Tap to read again' : 'Tap to reveal ✦'}</small>
              </span>
            </button>
          ))}</div>
          <button className="primary" onClick={next}>A little more hope <span>{'→'}</span></button>

          {openCard !== null && <div className="reveal-modal" onClick={closeCard}>
            <div className="reveal-card" role="dialog" aria-modal="true" aria-label={compliments[openCard][0]} onClick={e => e.stopPropagation()}>
              <div className="orbit" aria-hidden="true">
                {Array.from({ length: 8 }, (_, k) => <i key={k} style={{ '--k': k }}>✦</i>)}
              </div>
              <div className="sparkle-icon big">{['✧', '♡', '☼', '✿'][openCard]}</div>
              <h3>{compliments[openCard][0]}</h3>
              <p>{compliments[openCard][1]}</p>
              <button className="primary" onClick={closeCard}>Keep this {'♡'}</button>
            </div>
          </div>}

          <Confetti fireRef={confettiRef} />
        </section>}


        {scene === 'hope' && <section className="scene-content hope-scene">
          <p className="eyebrow">WISHES FOR YOU</p>
          <h2>Here's to the days <em>you haven't met yet.</em></h2>

          <div className="sky" aria-hidden="true">
            {SKY.map(([x, y], i) => (
              <b key={i}
                className={`sky-star ${i < hopeIndex || (i === hopeIndex && hopeDone) ? 'lit' : ''} ${i === hopeIndex && !hopeDone ? 'now' : ''}`}
                style={{ left: `${x}%`, top: `${y}%` }}>{'✦'}</b>
            ))}
            <i key={hopeIndex} className="fall" style={{ '--x': `${SKY[hopeIndex][0]}%`, '--y': `${SKY[hopeIndex][1]}%` }} />
          </div>

          <div className="hope-card sky-card" key={hopeIndex} ref={wishRef} aria-live="polite">
            <div className="wish-burst" aria-hidden="true">
              <b className="wish-orb" />
              <b className="wish-ring" /><b className="wish-ring r2" />
              {Array.from({ length: 14 }, (_, k) => <i key={k} style={{ '--a': `${k * (360 / 14)}deg`, '--d': `${(k % 3) * 0.08}s` }}>{'✦'}</i>)}
            </div>
            <small className="wish-count">WISH {hopeIndex + 1} OF {hopes.length}</small>
            <p>{hopes[hopeIndex].split(' ').map((w, i) => <span className="word" key={i} style={{ animationDelay: `${2.4 + i * 0.28}s` }}>{w}</span>)}</p>
          </div>

          <p className="auto-note">{hopeDone ? 'Every wish has arrived ✨' : 'A wish is travelling down from a star…'}</p>
          {hopeDone && <button className="primary arrive" onClick={next}>A little note, just for you {'♡'}</button>}

          <Confetti fireRef={confettiRef} />
        </section>}



        {scene === 'letter' && <section className="scene-content letter-scene">
          <p className="eyebrow">A NOTE, SEALED WITH A LITTLE STARDUST</p>
          {letterStage !== 'read' && <>
            <h2>Something I'd like you to <em>keep.</em></h2>
            <button className={`envelope ${letterStage === 'opening' ? 'opening' : ''}`} onClick={openLetter} aria-label="Open the birthday letter">
              <span className="env-back" /><span className="env-paper" /><span className="env-front" />
              <span className="env-flap" /><span className="env-seal">{'♡'}</span>
            </button>
            <p className="subcopy">{letterStage === 'closed' ? 'Tap the envelope to open your note.' : '…'}</p>
          </>}
          {letterStage === 'read' && <>
            <LetterCard />
            <button className="primary letter-next" onClick={next}>One last little surprise{'…'}</button>
          </>}
        </section>}

        {scene === 'finale' && <section className="finale-scene" onPointerDown={e => {
          if (e.target.closest('button, a, .wish-box, .letter-modal')) return
          if (launchRef.current) launchRef.current(e.clientX, e.clientY)
        }}>
          <Fireworks launchRef={launchRef} />
          <div className="balloons" aria-hidden="false">
            {BALLOONS.map((b, i) => !popped[i] && (
              <button key={i} className="balloon" aria-label="Pop the balloon" onClick={e => popBalloon(i, e)}
                style={{ left: `${b.l}%`, '--c': b.c, animationDuration: `${b.t}s`, animationDelay: `${-b.d}s` }} />
            ))}
          </div>
          <div className="finale-content">
            <p className="eyebrow">TONIGHT, THE SKY CELEBRATES YOU</p>
            <h1><Glow text="Happy Birthday," /><br /><em><Glow text="Uma!" start={1.1} /></em></h1>
            <p className="finale-copy">May your sky always be this full of light.</p>
            <div className="wish-box">
              <h2>A wish for your next chapter {'♡'}</h2>
<p>You are worth celebrating {'—'} today, tomorrow, and on all the ordinary days in between.</p>
              
                            <div className="final-blessing">So scratch your watches, wear your dresses, drive your car, live your life, and laugh your heart out. 😂😂</div>

              <div className="finale-actions">
                <button className="primary" onClick={() => setLetterModal(true)}>{'✉'} Read your letter again</button>
                <button className="ghost" onClick={() => { setScene('welcome'); setLetterStage('closed') }}>{'↺'} Start over</button>
              </div>
            </div>
            <p className="end-note">Tap the sky for fireworks {'·'} pop a balloon {'·'} made with a lot of good wishes. {'♡'}</p>
          </div>
          {letterModal && <div className="letter-modal" onClick={() => setLetterModal(false)}>
            <div onClick={e => e.stopPropagation()}><LetterCard onClose={() => setLetterModal(false)} /></div>
          </div>}
          <Confetti fireRef={confettiRef} />
        </section>}

        {scene !== 'welcome' && scene !== 'finale' && <button className="back-scene" onClick={back}>{'←'} Back</button>}
        {scene !== 'finale' && <div className="progress">{scenes.indexOf(scene) + 1} <span>/</span> 6</div>}
      </>
    )}
  </main>
}
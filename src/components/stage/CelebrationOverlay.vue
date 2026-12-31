<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue'
import type { ThemeName } from '@/types'

const props = defineProps<{
  theme: ThemeName
  /** 每次 +1 触发一次庆祝：抽奖 / 继续抽奖 / 查看中奖名单 */
  burstSeq: number
  /** 中奖名单界面常驻：随机位置持续绽放星星 / 烟花 */
  continuous?: boolean
}>()

type Shape = 'star' | 'dot' | 'ring' | 'spark'

interface Particle {
  shape: Shape
  x: number
  y: number
  px: number
  py: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  rot: number
  vr: number
  color: string
  gravity: number
  drag: number
  flicker: number
  trail: boolean
}

interface Rocket {
  x: number
  y: number
  px: number
  py: number
  vx: number
  vy: number
  targetY: number
  color: string
  scale: number
}

interface PendingRocket {
  at: number
  x: number
  targetY: number
  color: string
  scale: number
}

const TECH_COLORS = ['#7dd3fc', '#bae6fd', '#ffffff', '#818cf8', '#38bdf8', '#a5f3fc', '#c4b5fd']
const FESTIVE_COLORS = ['#fde68a', '#fbbf24', '#f87171', '#fca5a5', '#fff7ed', '#fb923c', '#f472b6', '#facc15']

let canvas: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let width = 0
let height = 0
let dpr = 1
let rafId = 0
let lastTs = 0
let nextAmbientAt = 0
let reduced = false
let ambientCount = 0
let rngState = 0x9e3779b9
let motionQuery: MediaQueryList | null = null

const particles: Particle[] = []
const rockets: Rocket[] = []
const pending: PendingRocket[] = []

function nextRand(): number {
  rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0
  return rngState / 4294967296
}
function rand(min: number, max: number): number {
  return min + nextRand() * (max - min)
}
function pick(list: readonly string[]): string {
  return list[Math.floor(nextRand() * list.length) % list.length] ?? '#ffffff'
}

function resize(): void {
  if (!canvas) return
  width = window.innerWidth
  height = window.innerHeight
  dpr = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
}

function makeParticle(input: {
  shape: Shape
  x: number
  y: number
  vx: number
  vy: number
  maxLife: number
  size: number
  color: string
  vr?: number
  gravity?: number
  drag?: number
  flicker?: number
  trail?: boolean
}): Particle {
  return {
    shape: input.shape,
    x: input.x,
    y: input.y,
    px: input.x,
    py: input.y,
    vx: input.vx,
    vy: input.vy,
    life: input.maxLife,
    maxLife: input.maxLife,
    size: input.size,
    rot: rand(0, Math.PI * 2),
    vr: input.vr ?? 0,
    color: input.color,
    gravity: input.gravity ?? 0,
    drag: input.drag ?? 1,
    flicker: input.flicker ?? 0,
    trail: input.trail ?? false,
  }
}

/** 蓝色主题：一簇星星向四周放射绽放 */
function spawnTechBloom(cx: number, cy: number, scale: number): void {
  particles.push(
    makeParticle({
      shape: 'ring',
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      maxLife: 0.8,
      size: 128 * scale,
      color: pick(TECH_COLORS),
    }),
  )
  particles.push(
    makeParticle({
      shape: 'ring',
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      maxLife: 0.56,
      size: 74 * scale,
      color: '#ffffff',
    }),
  )
  const count = Math.round(19 + 13 * scale)
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rand(-0.22, 0.22)
    const speed = rand(150, 500) * scale
    const isDot = i % 3 === 0
    particles.push(
      makeParticle({
        shape: isDot ? 'dot' : 'star',
        x: cx + Math.cos(angle) * rand(0, 16),
        y: cy + Math.sin(angle) * rand(0, 16),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        maxLife: rand(1.1, 1.85) * (0.85 + scale * 0.22),
        size: isDot ? rand(3, 6.5) : rand(5.5, 13.5) * scale,
        vr: rand(-3.8, 3.8),
        gravity: 140,
        drag: 0.962,
        flicker: rand(55, 130),
        color: pick(TECH_COLORS),
      }),
    )
  }
  for (let i = 0; i < 14; i++) {
    const angle = rand(0, Math.PI * 2)
    const speed = rand(300, 640) * scale
    particles.push(
      makeParticle({
        shape: 'dot',
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        maxLife: rand(0.55, 1.0),
        size: rand(1.6, 3.2),
        gravity: 50,
        drag: 0.948,
        flicker: rand(80, 160),
        color: pick(TECH_COLORS),
      }),
    )
  }
}

function triggerTechBurst(): void {
  const cx = width * 0.5
  const cy = height * 0.42
  spawnTechBloom(rand(cx - width * 0.06, cx + width * 0.06), rand(cy - height * 0.06, cy + height * 0.04), 1.32)
  spawnTechBloom(rand(width * 0.13, width * 0.28), rand(height * 0.22, height * 0.48), 0.92)
  spawnTechBloom(rand(width * 0.72, width * 0.87), rand(height * 0.22, height * 0.48), 0.92)
  spawnTechBloom(rand(width * 0.3, width * 0.7), rand(height * 0.12, height * 0.26), 0.72)
}

/** 红色主题：烟花升空后炸开 */
function scheduleRocket(at: number, scale: number): void {
  pending.push({
    at,
    x: width * rand(0.12, 0.88),
    targetY: height * rand(0.14, 0.42),
    color: pick(FESTIVE_COLORS),
    scale,
  })
}

function triggerFestiveBurst(now: number): void {
  scheduleRocket(now + 30, 1.35)
  for (let i = 1; i <= 6; i++) scheduleRocket(now + i * rand(75, 130), rand(0.9, 1.22))
}

function launchRocket(item: PendingRocket): void {
  const startY = height + 10
  const dist = Math.max(120, startY - item.targetY)
  const dur = rand(0.8, 1.05)
  rockets.push({
    x: item.x,
    y: startY,
    px: item.x,
    py: startY,
    vx: rand(-22, 22),
    vy: -dist / dur,
    targetY: item.targetY,
    color: item.color,
    scale: item.scale,
  })
}

function explodeRocket(rocket: Rocket): void {
  const { x, y, color, scale } = rocket
  particles.push(
    makeParticle({
      shape: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      maxLife: 0.72,
      size: 118 * scale,
      color,
    }),
  )
  particles.push(
    makeParticle({
      shape: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      maxLife: 0.48,
      size: 62 * scale,
      color: '#ffffff',
    }),
  )
  const count = Math.round(64 * scale)
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rand(-0.08, 0.08)
    const speed = rand(140, 405) * scale * (i % 2 === 0 ? 1 : 0.8)
    const useColor = nextRand() < 0.72 ? color : pick(FESTIVE_COLORS)
    particles.push(
      makeParticle({
        shape: i % 3 === 0 ? 'star' : 'spark',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        maxLife: rand(1.2, 2.15),
        size: i % 3 === 0 ? rand(4.2, 7) : rand(2.2, 4) * scale,
        vr: rand(-3, 3),
        gravity: 52,
        drag: 0.97,
        flicker: rand(45, 110),
        trail: true,
        color: useColor,
      }),
    )
  }
  for (let i = 0; i < 22; i++) {
    const angle = rand(0, Math.PI * 2)
    const speed = rand(30, 135) * scale
    particles.push(
      makeParticle({
        shape: 'dot',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        maxLife: rand(0.36, 0.74),
        size: rand(1.6, 3.2),
        gravity: 20,
        drag: 0.948,
        color: pick(['#fff7ed', '#fde68a', '#fca5a5']),
      }),
    )
  }
}

function spawnAmbient(now: number): void {
  ambientCount += 1
  if (props.theme === 'tech') {
    spawnTechBloom(rand(width * 0.08, width * 0.92), rand(height * 0.08, height * 0.72), rand(0.62, 0.9))
    if (ambientCount % 4 === 0) {
      spawnTechBloom(rand(width * 0.14, width * 0.86), rand(height * 0.1, height * 0.6), rand(0.5, 0.72))
    }
  } else {
    scheduleRocket(now, rand(0.92, 1.2))
    if (ambientCount % 3 === 0) scheduleRocket(now + 220, rand(0.8, 1.02))
  }
}

function clearAll(): void {
  particles.length = 0
  rockets.length = 0
  pending.length = 0
}

function step(dt: number): void {
  const dragPow = dt * 60
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    if (!p) continue
    p.px = p.x
    p.py = p.y
    const drag = Math.pow(p.drag, dragPow)
    p.vx *= drag
    p.vy *= drag
    p.vy += p.gravity * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.rot += p.vr * dt
    p.life -= dt
    if (p.life <= 0 || p.y > height + 80) particles.splice(i, 1)
  }
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]
    if (!r) continue
    r.px = r.x
    r.py = r.y
    r.x += r.vx * dt
    r.y += r.vy * dt
    r.vy += 95 * dt
    if (r.y <= r.targetY) {
      explodeRocket(r)
      rockets.splice(i, 1)
    }
  }
}

function drawSparkle(c: CanvasRenderingContext2D, x: number, y: number, size: number, rot: number, color: string, alpha: number): void {
  c.save()
  c.globalAlpha = alpha
  c.translate(x, y)
  // 柔和光晕
  c.globalAlpha = alpha * 0.24
  c.fillStyle = color
  c.beginPath()
  c.arc(0, 0, size * 0.95, 0, Math.PI * 2)
  c.fill()
  c.globalAlpha = alpha
  c.rotate(rot)
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 === 0 ? size : size * 0.28
    const ang = (i * Math.PI) / 4
    const px = Math.cos(ang) * radius
    const py = Math.sin(ang) * radius
    if (i === 0) c.moveTo(px, py)
    else c.lineTo(px, py)
  }
  c.closePath()
  c.fill()
  c.globalAlpha = alpha * 0.92
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(0, 0, size * 0.16, 0, Math.PI * 2)
  c.fill()
  c.restore()
}

function render(): void {
  if (!ctx || !canvas) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  ctx.globalCompositeOperation = 'lighter'

  for (const r of rockets) {
    const grad = ctx.createLinearGradient(r.px, r.py, r.x, r.y)
    grad.addColorStop(0, 'rgba(255,255,255,0)')
    grad.addColorStop(1, r.color)
    ctx.globalAlpha = 0.95
    ctx.strokeStyle = grad
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(r.px, r.py)
    ctx.lineTo(r.x, r.y)
    ctx.stroke()
    ctx.globalAlpha = 0.35
    ctx.fillStyle = r.color
    ctx.beginPath()
    ctx.arc(r.x, r.y, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2)
    ctx.fill()
  }

  for (const p of particles) {
    const t = Math.max(0, Math.min(1, p.life / p.maxLife))
    let alpha = Math.min(1, t * 1.35)
    if (p.flicker > 0) alpha *= 0.74 + 0.26 * Math.sin((p.maxLife - p.life) * p.flicker + p.rot)
    alpha = Math.max(0, alpha)
    if (alpha <= 0.01) continue

    if (p.shape === 'ring') {
      ctx.globalAlpha = t * t * 0.72
      ctx.strokeStyle = p.color
      ctx.lineWidth = 2.4 * t + 0.5
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * (1.08 - t * 0.92) + 5, 0, Math.PI * 2)
      ctx.stroke()
    } else if (p.shape === 'star') {
      drawSparkle(ctx, p.x, p.y, p.size * (0.45 + t * 0.55), p.rot, p.color, alpha)
    } else if (p.shape === 'spark' || p.trail) {
      ctx.globalAlpha = alpha * 0.8
      ctx.strokeStyle = p.color
      ctx.lineWidth = Math.max(0.8, p.size * 0.85 * (0.4 + t * 0.6))
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(p.px, p.py)
      ctx.lineTo(p.x, p.y)
      ctx.stroke()
      ctx.globalAlpha = alpha
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, Math.max(0.6, p.size * 0.55 * t + 0.4), 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = alpha * 0.85
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(p.x, p.y, Math.max(0.4, p.size * 0.22 * t), 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.globalAlpha = alpha * 0.9
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, Math.max(0.5, p.size * t + 0.5), 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = alpha * 0.65
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(p.x, p.y, Math.max(0.35, p.size * 0.36 * t), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}

function isActive(): boolean {
  if (particles.length > 0 || rockets.length > 0 || pending.length > 0) return true
  return Boolean(props.continuous && props.theme !== 'minimal' && !reduced)
}

function frame(ts: number): void {
  if (!lastTs) lastTs = ts
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000))
  lastTs = ts

  if (props.continuous && props.theme !== 'minimal' && !reduced) {
    if (!nextAmbientAt) nextAmbientAt = ts + 180
    if (ts >= nextAmbientAt) {
      spawnAmbient(ts)
      nextAmbientAt = ts + (props.theme === 'tech' ? rand(650, 1100) : rand(680, 1200))
    }
  }

  for (let i = pending.length - 1; i >= 0; i--) {
    const item = pending[i]
    if (item && ts >= item.at) {
      launchRocket(item)
      pending.splice(i, 1)
    }
  }

  step(dt)
  render()

  if (isActive()) rafId = requestAnimationFrame(frame)
  else rafId = 0
}

function startLoop(): void {
  if (rafId || reduced) return
  lastTs = 0
  rafId = requestAnimationFrame(frame)
}

function trigger(): void {
  if (props.theme === 'minimal' || reduced) return
  const now = performance.now()
  if (props.theme === 'tech') triggerTechBurst()
  else triggerFestiveBurst(now)
  startLoop()
}

watch(
  () => props.burstSeq,
  () => trigger(),
)

watch(
  () => props.continuous,
  (on) => {
    if (on && props.theme !== 'minimal' && !reduced) {
      nextAmbientAt = 0
      startLoop()
    }
  },
)

watch(
  () => props.theme,
  (next) => {
    clearAll()
    if (next === 'minimal') {
      if (rafId) cancelAnimationFrame(rafId)
      rafId = 0
    } else if (props.continuous) {
      nextAmbientAt = 0
      startLoop()
    }
  },
)

function onMotionChange(event: MediaQueryListEvent): void {
  reduced = event.matches
  if (reduced) {
    clearAll()
    if (rafId) cancelAnimationFrame(rafId)
    rafId = 0
    render()
  }
}

onMounted(() => {
  canvas = document.createElement('canvas')
  canvas.className = 'celebration-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.appendChild(canvas)
  ctx = canvas.getContext('2d')
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = motionQuery.matches
  motionQuery.addEventListener('change', onMotionChange)
  resize()
  window.addEventListener('resize', resize)
  if (props.continuous && props.theme !== 'minimal' && !reduced) startLoop()
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  rafId = 0
  clearAll()
  window.removeEventListener('resize', resize)
  motionQuery?.removeEventListener('change', onMotionChange)
  canvas?.remove()
  canvas = null
  ctx = null
})
</script>

<template>
  <span class="celebration-anchor" hidden></span>
</template>

<style scoped>
.celebration-anchor { display: none; }
</style>

<style>
.celebration-canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 500;
  pointer-events: none;
}
</style>

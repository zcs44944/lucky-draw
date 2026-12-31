<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { DrawPhase } from '@/stores/draw'
import type { Participant } from '@/types'
import { OrbField } from '@/composables/useOrbPhysics'
import { useTheme } from '@/composables/useTheme'
import { CLOCK_HOURS, ZODIAC_ANIMALS, getClockHourIndex, getZodiacForDate } from '@/utils/calendar'

const props = defineProps<{
  participants: Participant[]
  excludedIds?: string[]
  phase: DrawPhase
  highlightId?: string | null
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const theme = useTheme()
const field = new OrbField()
let rafId = 0
let lastTime = 0
let observer: ResizeObserver | null = null
let reducedQuery: MediaQueryList | null = null

const excludedSet = computed(() => new Set(props.excludedIds ?? []))

const palettes = {
  tech: {
    bg1: 'rgba(16, 62, 132, 0.34)',
    bg2: 'rgba(4, 12, 34, 0.76)',
    pillBg: 'rgba(15, 42, 88, 0.9)',
    pillBorder: 'rgba(56, 189, 248, 0.6)',
    text: '#e0f2fe',
    ring: '#38bdf8',
    ring2: '#818cf8',
    winBg: '#fde047',
    winText: '#1e1b4b',
    beam: 'rgba(250, 204, 21, 0.16)',
  },
  festive: {
    bg1: 'rgba(220, 38, 38, 0.28)',
    bg2: 'rgba(45, 8, 12, 0.78)',
    pillBg: 'rgba(116, 20, 28, 0.92)',
    pillBorder: 'rgba(251, 191, 36, 0.65)',
    text: '#fef3c7',
    ring: '#fbbf24',
    ring2: '#f97316',
    winBg: '#fde047',
    winText: '#7f1d1d',
    beam: 'rgba(253, 224, 71, 0.18)',
  },
  minimal: {
    bg1: 'rgba(219, 234, 254, 0.55)',
    bg2: 'rgba(255, 255, 255, 0.92)',
    pillBg: 'rgba(255, 255, 255, 0.97)',
    pillBorder: 'rgba(59, 130, 246, 0.38)',
    text: '#0f172a',
    ring: '#3b82f6',
    ring2: '#0ea5e9',
    winBg: '#2563eb',
    winText: '#ffffff',
    beam: 'rgba(59, 130, 246, 0.14)',
  },
}
const palette = computed(() => palettes[theme.current.value])

function resize() {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(rect.width * dpr)
  canvas.height = Math.round(rect.height * dpr)
  field.setSize(rect.width, rect.height)
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/**
 * 圈外主题刻度环：
 * - 盛典金红：金色十二生肖，当年生肖（按公历年份判断）更大更亮并带光环；
 * - 星际深空：12 小时时钟刻度，当前小时更大更亮并带光环；
 * - 极简白昼不绘制。
 */
function drawOuterRing(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number) {
  const themeName = theme.current.value
  if (themeName === 'minimal') return
  const size = Math.min(field.width, field.height)
  const base = size * 0.046
  const labelR = R + size * 0.036
  const festive = themeName === 'festive'
  const labels: readonly string[] = festive ? ZODIAC_ANIMALS : CLOCK_HOURS
  const activeIndex = festive ? getZodiacForDate().index : getClockHourIndex()
  const colorBase = festive ? 'rgba(253, 230, 138, 0.72)' : 'rgba(125, 211, 252, 0.68)'
  const colorActive = festive ? '#fff7cc' : '#ffffff'
  const glowColor = festive ? '#fbbf24' : '#38bdf8'
  const fontFamily = festive
    ? "'STKaiti', 'KaiTi', 'Songti SC', 'SimSun', serif"
    : "'JetBrains Mono', 'Consolas', monospace"

  // 外圈细虚线导轨
  ctx.save()
  ctx.strokeStyle = festive ? 'rgba(251, 191, 36, 0.16)' : 'rgba(56, 189, 248, 0.16)'
  ctx.lineWidth = 1
  ctx.setLineDash([2, 8])
  ctx.beginPath()
  ctx.arc(cx, cy, labelR + base * 0.82, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  for (let i = 0; i < labels.length; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 6
    const dx = Math.cos(angle)
    const dy = Math.sin(angle)
    const active = i === activeIndex
    const lx = cx + dx * labelR
    const ly = cy + dy * labelR

    // 指向主圆环的刻度短线
    ctx.save()
    ctx.strokeStyle = active ? colorActive : colorBase
    ctx.globalAlpha = active ? 0.95 : 0.42
    ctx.lineWidth = active ? 2.4 : 1.1
    ctx.beginPath()
    ctx.moveTo(cx + dx * (R + 3.5), cy + dy * (R + 3.5))
    ctx.lineTo(cx + dx * (R + (active ? 15 : 8.5)), cy + dy * (R + (active ? 15 : 8.5)))
    ctx.stroke()
    ctx.restore()

    if (active) {
      const haloR = base * 0.94
      const grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, haloR)
      grad.addColorStop(0, festive ? 'rgba(253, 224, 71, 0.28)' : 'rgba(125, 211, 252, 0.26)')
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(lx, ly, haloR, 0, Math.PI * 2)
      ctx.fill()
      ctx.save()
      ctx.strokeStyle = colorActive
      ctx.globalAlpha = 0.55
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(lx, ly, haloR * 0.72, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }

    ctx.save()
    const fontPx = active ? base * 1.42 : base
    ctx.font = `${active ? 800 : 600} ${fontPx}px ${fontFamily}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = active ? colorActive : colorBase
    ctx.shadowColor = active ? glowColor : festive ? 'rgba(251, 191, 36, 0.42)' : 'rgba(56, 189, 248, 0.4)'
    ctx.shadowBlur = active ? 22 : 7
    ctx.fillText(labels[i] ?? '', lx, ly + (active ? 0.5 : 0))
    ctx.restore()
  }
}

function render(now: number) {
  const canvas = canvasRef.value
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) return
  const dpr = canvas.width / Math.max(1, field.width)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, field.width, field.height)
  const { x: cx, y: cy } = field.center
  const R = field.radius
  const pal = palette.value

  const grad = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R)
  grad.addColorStop(0, pal.bg1)
  grad.addColorStop(1, pal.bg2)
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.fill()

  // 慢速环绕能量粒子（确定性相位，不用随机数）
  ctx.save()
  ctx.fillStyle = pal.ring
  for (let i = 0; i < 28; i++) {
    const ang = i * 2.39996 + now * (0.00008 + (i % 5) * 0.00002)
    const dist = R * (0.18 + ((i * 37) % 70) / 100)
    ctx.globalAlpha = 0.16 + ((i % 3) * 0.08)
    ctx.beginPath()
    ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 1.4 + (i % 2), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(now * (props.phase === 'rolling' ? 0.00045 : 0.00012))
  ctx.strokeStyle = pal.ring
  ctx.globalAlpha = 0.55
  ctx.lineWidth = 2
  ctx.setLineDash([14, 10])
  ctx.beginPath()
  ctx.arc(0, 0, R - 2, 0, Math.PI * 2)
  ctx.stroke()
  ctx.rotate(-now * 0.0009)
  ctx.globalAlpha = 0.28
  ctx.strokeStyle = pal.ring2
  ctx.setLineDash([3, 14])
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.92, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  // 外圈能量刻度（缓慢旋转，随抽奖状态加快）
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(now * (props.phase === 'rolling' ? 0.00016 : 0.00004))
  ctx.strokeStyle = pal.ring
  for (let i = 0; i < 48; i++) {
    const ang = (i / 48) * Math.PI * 2
    const major = i % 4 === 0
    const inner = major ? R - 13 : R - 7
    ctx.globalAlpha = major ? 0.5 : 0.2
    ctx.lineWidth = major ? 1.7 : 1
    ctx.beginPath()
    ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner)
    ctx.lineTo(Math.cos(ang) * (R - 1), Math.sin(ang) * (R - 1))
    ctx.stroke()
  }
  ctx.restore()

  // 环绕光弧：随抽奖节奏旋转，让碰撞更有能量感
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(now * (props.phase === 'rolling' ? 0.0016 : 0.0004))
  ctx.strokeStyle = pal.ring
  ctx.lineCap = 'round'
  ctx.lineWidth = 3
  ctx.globalAlpha = props.phase === 'rolling' ? 0.85 : 0.5
  ctx.beginPath()
  ctx.arc(0, 0, R - 5, -0.26, 0.12)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 0, R - 5, Math.PI - 0.22, Math.PI + 0.14)
  ctx.stroke()
  ctx.restore()

  // 碰撞闪光：名字互相撞击瞬间的扩散圆环
  for (const im of field.impacts) {
    const age = now - im.t
    if (age < 0 || age > 360) continue
    const k = age / 360
    ctx.save()
    ctx.globalAlpha = (1 - k) * 0.72 * im.strength
    ctx.strokeStyle = pal.winBg
    ctx.lineWidth = 2.2 * (1 - k) + 0.4
    ctx.beginPath()
    ctx.arc(im.x, im.y, 4 + k * 26, 0, Math.PI * 2)
    ctx.stroke()
    ctx.globalAlpha = (1 - k) * 0.45 * im.strength
    ctx.fillStyle = pal.winBg
    ctx.beginPath()
    ctx.arc(im.x, im.y, 2.2 * (1 - k), 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  if (props.phase === 'rolling' && !field.reducedMotion) {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(now * 0.003)
    const sweep = ctx.createConicGradient(0, 0, 0)
    sweep.addColorStop(0, 'rgba(56, 189, 248, 0)')
    sweep.addColorStop(0.12, theme.current.value === 'minimal' ? 'rgba(59,130,246,0.10)' : 'rgba(56,189,248,0.16)')
    sweep.addColorStop(0.13, 'rgba(56, 189, 248, 0)')
    sweep.addColorStop(1, 'rgba(56, 189, 248, 0)')
    ctx.fillStyle = sweep
    ctx.beginPath()
    ctx.arc(0, 0, R - 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  ctx.save()
  ctx.shadowColor = pal.ring
  ctx.shadowBlur = props.phase === 'rolling' ? 26 : 14
  ctx.strokeStyle = pal.ring
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  drawOuterRing(ctx, cx, cy, R)

  const sorted = [...field.bodies].sort((a, b) => (a.id === field.highlightId ? 1 : b.id === field.highlightId ? -1 : 0))
  const fontPx = field.fontPx
  ctx.font = `700 ${fontPx}px "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const isLocking = Boolean(field.highlightId) && props.phase === 'revealing'
  if (isLocking && field.highlightId) {
    const target = field.bodies.find((b) => b.id === field.highlightId)
    if (target) {
      // 锁定光束与扩散光环
      const beamGrad = ctx.createLinearGradient(cx, cy - R, target.x, target.y)
      beamGrad.addColorStop(0, 'rgba(253, 224, 71, 0)')
      beamGrad.addColorStop(1, pal.beam)
      ctx.fillStyle = beamGrad
      ctx.beginPath()
      ctx.moveTo(cx - 10, cy)
      ctx.lineTo(target.x - target.hw - 16, target.y)
      ctx.lineTo(target.x + target.hw + 16, target.y)
      ctx.lineTo(cx + 10, cy)
      ctx.closePath()
      ctx.fill()

      const pulse = (now % 900) / 900
      ctx.save()
      ctx.strokeStyle = pal.winBg
      ctx.globalAlpha = (1 - pulse) * 0.85
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(target.x, target.y, Math.max(target.hw, target.hh) + pulse * 38, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      // 锁定目标外圈旋转虚线环 + 四角星芒
      ctx.save()
      ctx.translate(target.x, target.y)
      ctx.rotate(now * 0.0026)
      ctx.strokeStyle = pal.winBg
      ctx.globalAlpha = 0.9
      ctx.lineWidth = 2
      ctx.setLineDash([5, 6])
      ctx.beginPath()
      ctx.arc(0, 0, Math.max(target.hw, target.hh) + 15, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#ffffff'
      for (let s = 0; s < 4; s++) {
        const ang = (s * Math.PI) / 2
        const rr = Math.max(target.hw, target.hh) + 15
        ctx.save()
        ctx.translate(Math.cos(ang) * rr, Math.sin(ang) * rr)
        ctx.rotate(now * 0.004)
        ctx.beginPath()
        ctx.moveTo(0, -4.5)
        ctx.lineTo(1.4, -1.4)
        ctx.lineTo(4.5, 0)
        ctx.lineTo(1.4, 1.4)
        ctx.lineTo(0, 4.5)
        ctx.lineTo(-1.4, 1.4)
        ctx.lineTo(-4.5, 0)
        ctx.lineTo(-1.4, -1.4)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      }
      ctx.restore()
    }
  }

  for (const b of sorted) {
    const isWin = b.id === field.highlightId
    const label = field.label(b.name)
    const w = b.hw * 2
    const h = b.hh * 2
    ctx.save()
    if (isWin) {
      ctx.shadowColor = pal.winBg
      ctx.shadowBlur = 34 + Math.sin(now * 0.012) * 8
      ctx.fillStyle = pal.winBg
      roundRect(ctx, b.x - w / 2 - 3, b.y - h / 2 - 3, w + 6, h + 6, (h + 6) / 2)
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2.6
      ctx.stroke()
      ctx.fillStyle = pal.winText
    } else {
      ctx.globalAlpha = props.phase === 'rolling' ? 0.97 : 0.72
      ctx.shadowColor = pal.ring
      ctx.shadowBlur = props.phase === 'rolling' ? 9 : 4
      ctx.fillStyle = pal.pillBg
      roundRect(ctx, b.x - w / 2, b.y - h / 2, w, h, h / 2)
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.strokeStyle = pal.pillBorder
      ctx.lineWidth = 1
      ctx.stroke()
      // 药丸顶部柔光，让名牌更立体精致
      ctx.globalAlpha = props.phase === 'rolling' ? 0.14 : 0.09
      ctx.fillStyle = '#ffffff'
      roundRect(ctx, b.x - w / 2 + 4, b.y - h / 2 + 2, w - 8, h * 0.34, h * 0.17)
      ctx.fill()
      ctx.globalAlpha = props.phase === 'rolling' ? 0.97 : 0.72
      ctx.fillStyle = pal.text
    }
    ctx.fillText(label, b.x, b.y + 0.5)
    ctx.restore()
  }
}

function loop(now: number) {
  const dt = lastTime ? now - lastTime : 16.7
  lastTime = now
  field.mode =
    props.phase === 'rolling'
      ? 'fast'
      : props.phase === 'paused'
        ? 'slow'
        : props.phase === 'revealing'
          ? 'cruise'
          : 'slow'
  field.highlightId = props.highlightId ?? null
  field.step(dt, now)
  render(now)
  rafId = requestAnimationFrame(loop)
}

function syncParticipants(resetBase = false) {
  if (resetBase) field.resetSizeBase()
  field.setParticipants(props.participants, excludedSet.value)
}

watch(() => props.participants, () => syncParticipants(true))
watch(excludedSet, () => syncParticipants(false))

onMounted(() => {
  reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  field.reducedMotion = reducedQuery.matches
  reducedQuery.addEventListener('change', onMotionChange)
  resize()
  syncParticipants(true)
  observer = new ResizeObserver(resize)
  if (canvasRef.value) observer.observe(canvasRef.value)
  rafId = requestAnimationFrame(loop)
})

function onMotionChange(e: MediaQueryListEvent) {
  field.reducedMotion = e.matches
}

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId)
  observer?.disconnect()
  reducedQuery?.removeEventListener('change', onMotionChange)
})

defineExpose({
  getViewportPosition(id: string): { x: number; y: number } | null {
    const local = field.getPosition(id)
    const canvas = canvasRef.value
    if (!local || !canvas) return null
    const rect = canvas.getBoundingClientRect()
    return { x: rect.left + local.x, y: rect.top + local.y }
  },
  /** 原子读取该名牌在视口中的实时中心坐标并立即从圈内移除，保证飞出与消失完全同步 */
  launchBody(id: string): { x: number; y: number } | null {
    const local = field.getPosition(id)
    const canvas = canvasRef.value
    field.removeBody(id)
    if (!local || !canvas) return null
    const rect = canvas.getBoundingClientRect()
    return { x: rect.left + local.x, y: rect.top + local.y }
  },
})
</script>

<template>
  <div class="orb-wrap">
    <canvas ref="canvasRef" class="orb-canvas" aria-label="全员名单碰撞能量圈" />
  </div>
</template>

<style scoped>
.orb-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 1;
  max-height: min(62vh, 620px);
  max-width: min(62vh, 620px);
  margin: 0 auto;
}
.orb-canvas { width: 100%; height: 100%; display: block; }
</style>

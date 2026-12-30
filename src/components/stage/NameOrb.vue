<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { DrawPhase } from '@/stores/draw'
import type { Participant } from '@/types'
import { OrbField } from '@/composables/useOrbPhysics'
import { useTheme } from '@/composables/useTheme'

const props = defineProps<{
  participants: Participant[]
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

const palettes = {
  tech: {
    bg1: 'rgba(14, 50, 110, 0.32)',
    bg2: 'rgba(4, 12, 34, 0.72)',
    pillBg: 'rgba(15, 42, 88, 0.88)',
    pillBorder: 'rgba(56, 189, 248, 0.55)',
    text: '#e0f2fe',
    ring: '#38bdf8',
    ring2: '#818cf8',
    winBg: '#fde047',
    winText: '#1e1b4b',
  },
  festive: {
    bg1: 'rgba(220, 38, 38, 0.26)',
    bg2: 'rgba(45, 8, 12, 0.75)',
    pillBg: 'rgba(116, 20, 28, 0.9)',
    pillBorder: 'rgba(251, 191, 36, 0.6)',
    text: '#fef3c7',
    ring: '#fbbf24',
    ring2: '#f97316',
    winBg: '#fde047',
    winText: '#7f1d1d',
  },
  minimal: {
    bg1: 'rgba(219, 234, 254, 0.55)',
    bg2: 'rgba(255, 255, 255, 0.88)',
    pillBg: 'rgba(255, 255, 255, 0.96)',
    pillBorder: 'rgba(59, 130, 246, 0.36)',
    text: '#0f172a',
    ring: '#3b82f6',
    ring2: '#0ea5e9',
    winBg: '#1d4ed8',
    winText: '#ffffff',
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

  // 能量球底面
  const grad = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R)
  grad.addColorStop(0, pal.bg1)
  grad.addColorStop(1, pal.bg2)
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.fill()

  // 内圈科技刻度环 / 装饰光环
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

  // 滚动时的雷达扫光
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

  // 外边框发光
  ctx.save()
  ctx.shadowColor = pal.ring
  ctx.shadowBlur = props.phase === 'rolling' ? 26 : 14
  ctx.strokeStyle = pal.ring
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  // 先画普通名字，再画被点亮的奖名（置顶）
  const sorted = [...field.bodies].sort((a, b) => (a.id === field.highlightId ? 1 : b.id === field.highlightId ? -1 : 0))
  const fontPx = field.fontPx
  ctx.font = `700 ${fontPx}px "PingFang SC", "Microsoft YaHei", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  for (const b of sorted) {
    const isWin = b.id === field.highlightId
    const label = field.label(b.name)
    const w = b.hw * 2
    const h = b.hh * 2
    ctx.save()
    if (isWin) {
      ctx.shadowColor = pal.winBg
      ctx.shadowBlur = 28
      ctx.fillStyle = pal.winBg
      roundRect(ctx, b.x - w / 2, b.y - h / 2, w, h, h / 2)
      ctx.fill()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = pal.winText
    } else {
      ctx.globalAlpha = props.phase === 'revealing' || props.phase === 'paused' ? 0.72 : 0.96
      ctx.shadowColor = pal.ring
      ctx.shadowBlur = props.phase === 'rolling' ? 8 : 3
      ctx.fillStyle = pal.pillBg
      roundRect(ctx, b.x - w / 2, b.y - h / 2, w, h, h / 2)
      ctx.fill()
      ctx.strokeStyle = pal.pillBorder
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.fillStyle = pal.text
    }
    ctx.fillText(label, b.x, b.y + 0.5)
    ctx.restore()
  }
}

function loop(now: number) {
  const dt = lastTime ? now - lastTime : 16.7
  lastTime = now
  field.mode = props.phase === 'rolling' ? 'fast' : props.phase === 'revealing' ? 'cruise' : props.phase === 'paused' ? 'frozen' : 'cruise'
  field.highlightId = props.highlightId ?? null
  field.step(dt, now)
  render(now)
  rafId = requestAnimationFrame(loop)
}

watch(
  () => props.participants,
  (list) => field.setParticipants(list),
  { immediate: true, deep: false },
)

onMounted(() => {
  reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  field.reducedMotion = reducedQuery.matches
  reducedQuery.addEventListener('change', onMotionChange)
  resize()
  field.setParticipants(props.participants)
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
  /** 返回指定姓名牌在视口中的实时中心坐标，供「从圈中飞出」动画取起点 */
  getViewportPosition(id: string): { x: number; y: number } | null {
    const local = field.getPosition(id)
    const canvas = canvasRef.value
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
  max-height: min(64vh, 640px);
  max-width: min(64vh, 640px);
  margin: 0 auto;
}
.orb-canvas { width: 100%; height: 100%; display: block; }
</style>

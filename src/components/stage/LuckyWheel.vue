<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { WheelRecord, WheelSlice } from '@/types'
import { useWheelStore } from '@/stores/wheel'
import { useParticipantStore } from '@/stores/participant'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { useAudio } from '@/composables/useAudio'
import { useTheme } from '@/composables/useTheme'
import { randomInt } from '@/composables/useRandom'
import {
  buildWheelSlices,
  computeTargetRotation,
  landedSliceIndex,
  pickWheelIndex,
  stepPointerPhysics,
  wheelEase,
  type PointerPhysicsState,
} from '@/utils/wheelCore'
import { exportWheelXlsx } from '@/utils/io'
import ConfettiBurst from '@/components/stage/ConfettiBurst.vue'

const WHEEL_ANGLE_KEY = 'luckydraw:wheel-angle'

function readSavedAngle(): number {
  try {
    const raw = Number(localStorage.getItem(WHEEL_ANGLE_KEY) ?? 0)
    if (!Number.isFinite(raw)) return 0
    return ((raw % 360) + 360) % 360
  } catch {
    return 0
  }
}

function saveAngle(angle: number): void {
  try {
    const mod = ((angle % 360) + 360) % 360
    localStorage.setItem(WHEEL_ANGLE_KEY, String(Math.round(mod * 1000) / 1000))
  } catch {
    // 隐私模式存储不可用时仅保持内存角度
  }
}

const wheelStore = useWheelStore()
const participantStore = useParticipantStore()
const settingsStore = useSettingsStore()
const toast = useToast()
const audio = useAudio()
const theme = useTheme()

/** 当前显示角度（顺时针 deg），未转动时保持上次停稳位置 */
const rotation = ref(readSavedAngle())
const pointerAngle = ref(0)
const spinning = ref(false)
const lastRecord = ref<WheelRecord | null>(null)
const playerInput = ref('')

/**
 * 屏幕上的扇区快照：转盘转动和停稳展示期间保持冻结，
 * 即使抽中后库存减少，格子也绝不会在指针下移位；只在下一次开转瞬间重排。
 * 若打开页面时奖池已抽空，则用满库存布局展示冻结的转盘，并叠加「已抽空」状态。
 */
function initialSlices(): WheelSlice[] {
  if (wheelStore.gifts.length > 0 && wheelStore.totalRemaining === 0) {
    return buildWheelSlices(
      wheelStore.gifts.map((g) => ({ ...g, remaining: g.total })),
      wheelStore.settings,
    )
  }
  return buildWheelSlices(wheelStore.gifts, wheelStore.settings)
}

const displaySlices = ref<WheelSlice[]>(initialSlices())
const sectorDeg = computed(() => 360 / Math.max(1, displaySlices.value.length))
const labelFont = computed(() => (displaySlices.value.length > 14 ? 12 : displaySlices.value.length > 9 ? 14 : 16))
const maxLabelChars = computed(() => (displaySlices.value.length > 12 ? 4 : 6))
const showPlayerInput = computed(() => wheelStore.settings.recordPlayer && !spinning.value && !allSoldOut.value)
/** 奖池抽空即锁定：即使开启谢谢参与，也不再允许转动或产生记录 */
const allSoldOut = computed(() => wheelStore.totalRemaining === 0)
const noGifts = computed(() => wheelStore.gifts.length === 0)

const pegs = computed(() => {
  const n = displaySlices.value.length
  if (n <= 1) return []
  return Array.from({ length: n }, (_, i) => {
    const rad = (i * (360 / n) * Math.PI) / 180
    return { x: 250 + 226 * Math.sin(rad), y: 250 - 226 * Math.cos(rad) }
  })
})

const themeStyle = computed(() => {
  const t = theme.current.value
  if (t === 'festive') {
    return {
      colors: ['#c81d25', '#f8e3b4', '#b91c1c', '#fde68a'],
      text: ['#fff7ed', '#7f1d1d', '#fff7ed', '#7f1d1d'],
      thanksColor: '#7f1d1d',
      thanksText: '#fde68a',
      rim: '#f59e0b',
      rimBg: '#7f1d1d',
      peg: '#fef08a',
      hub: 'radial-gradient(circle, #ef4444, #991b1b)',
    }
  }
  if (t === 'minimal') {
    return {
      colors: ['#ffffff', '#ffedd5', '#f8fafc', '#fef3c7'],
      text: ['#1e293b', '#9a3412', '#1e293b', '#9a3412'],
      thanksColor: '#e2e8f0',
      thanksText: '#475569',
      rim: '#fb923c',
      rimBg: '#fdba74',
      peg: '#f97316',
      hub: 'radial-gradient(circle, #fb923c, #ea580c)',
    }
  }
  return {
    colors: ['#0f2d5c', '#16437e', '#0c244b', '#1d4ed8'],
    text: ['#e0f2fe', '#dbeafe', '#e0f2fe', '#ffffff'],
    thanksColor: '#0b1a38',
    thanksText: '#7dd3fc',
    rim: '#38bdf8',
    rimBg: '#0c2c5e',
    peg: '#bae6fd',
    hub: 'radial-gradient(circle, #0ea5e9, #1d4ed8)',
  }
})

const bulbs = Array.from({ length: 24 }, (_, i) => ({
  angle: i * 15,
  style: {
    left: `${50 + 47.2 * Math.sin((i * 15 * Math.PI) / 180)}%`,
    top: `${50 - 47.2 * Math.cos((i * 15 * Math.PI) / 180)}%`,
    animationDelay: `${(i % 2) * 0.6}s`,
  },
}))

function polar(r: number, degClockwiseFromTop: number): { x: number; y: number } {
  const rad = ((degClockwiseFromTop - 90) * Math.PI) / 180
  return { x: 250 + r * Math.cos(rad), y: 250 + r * Math.sin(rad) }
}

function slicePath(index: number): string {
  const start = polar(240, index * sectorDeg.value)
  const end = polar(240, (index + 1) * sectorDeg.value)
  const largeArc = sectorDeg.value > 180 ? 1 : 0
  return `M 250 250 L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A 240 240 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`
}

function sliceFill(index: number, giftId: string | null): string {
  const s = themeStyle.value
  if (giftId === null) return s.thanksColor
  return s.colors[index % s.colors.length]
}

function sliceText(index: number, giftId: string | null): string {
  const s = themeStyle.value
  if (giftId === null) return s.thanksText
  return s.text[index % s.text.length]
}

function shortLabel(label: string): string {
  return label.length > maxLabelChars.value ? `${label.slice(0, maxLabelChars.value - 1)}…` : label
}

function pickRandomPlayer(): void {
  const list = participantStore.items
  if (list.length === 0) return toast.error('名单抽奖里还没有人员，可直接手动输入上台人姓名')
  playerInput.value = list[randomInt(list.length)].name
}

let rafId = 0
let spinStartTime = 0
let spinStartAngle = 0
let spinTargetAngle = 0
let spinDurationMs = 0
let activeSpinList: WheelSlice[] = []
let prevFrameTime = 0
let prevAngle = 0
let pointerState: PointerPhysicsState = { angleDeg: 0, velocityDeg: 0 }
let lastTickAt = 0

function startSpin(): void {
  if (spinning.value || allSoldOut.value) return
  const fresh = buildWheelSlices(wheelStore.gifts, wheelStore.settings)
  if (fresh.length === 0) return

  // 开转这一刻才更新扇区排布；起点严格沿用当前停稳角度
  displaySlices.value = fresh
  activeSpinList = [...fresh]
  const targetIndex = pickWheelIndex(fresh.length)
  const ratio = (randomInt(1000) / 1000 - 0.5) * 0.44
  const extraSpins = 5 + randomInt(3)
  spinStartAngle = rotation.value
  spinTargetAngle = computeTargetRotation(spinStartAngle, targetIndex, fresh.length, extraSpins, ratio)
  spinDurationMs = wheelStore.settings.spinDurationMs
  spinStartTime = performance.now()
  prevFrameTime = spinStartTime
  prevAngle = spinStartAngle

  spinning.value = true
  void audio.startCustom()
}

function finishSpin(): void {
  const idx = landedSliceIndex(rotation.value, activeSpinList.length)
  const slice = activeSpinList[idx]
  try {
    if (slice) {
      const record = wheelStore.commitResult(slice, playerInput.value)
      lastRecord.value = record
      playerInput.value = ''
      saveAngle(rotation.value)
      audio.playWin()
    }
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '抽奖失败')
  } finally {
    spinning.value = false
    audio.stopCustom()
  }
}

function tick(now: number) {
  const dtSec = Math.min(0.05, Math.max(0.001, (now - prevFrameTime) / 1000))
  prevFrameTime = now

  let crossings = 0
  let omega = 0
  if (spinning.value) {
    const t = Math.min(1, (now - spinStartTime) / Math.max(1, spinDurationMs))
    const eased = wheelEase(t)
    const nextAngle = spinStartAngle + (spinTargetAngle - spinStartAngle) * eased
    omega = (nextAngle - prevAngle) / dtSec
    const degPerSector = 360 / Math.max(1, activeSpinList.length)
    crossings = Math.floor(nextAngle / degPerSector) - Math.floor(prevAngle / degPerSector)
    rotation.value = nextAngle
    prevAngle = nextAngle

    if (crossings > 0 && now - lastTickAt > 42) {
      lastTickAt = now
      audio.playTick()
    }
    if (t >= 1) finishSpin()
  }

  pointerState = stepPointerPhysics(pointerState, spinning.value ? crossings : 0, spinning.value ? omega : 0, dtSec)
  pointerAngle.value = pointerState.angleDeg
  rafId = requestAnimationFrame(tick)
}

function onKeydown(e: KeyboardEvent) {
  if (e.repeat) return
  const target = e.target as HTMLElement | null
  if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) return
  if (e.code === 'Space') {
    e.preventDefault()
    startSpin()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  const params = new URLSearchParams(window.location.search)
  if (params.get('demo') === '1' && params.get('preview') === 'wheel-result') {
    const idx = displaySlices.value.findIndex((s) => s.giftId !== null)
    const target = displaySlices.value[idx]
    if (target) {
      rotation.value = computeTargetRotation(rotation.value, idx, displaySlices.value.length, 1, 0)
      prevAngle = rotation.value
      saveAngle(rotation.value)
      lastRecord.value = wheelStore.commitResult(target)
    }
  }
  rafId = requestAnimationFrame(tick)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId)
  window.removeEventListener('keydown', onKeydown)
  audio.stopCustom()
})

defineExpose({ startSpin })
</script>

<template>
  <div class="wheel-stage">
    <div class="wheel-col">
      <div class="wheel-shell" :style="{ borderColor: themeStyle.rim, background: themeStyle.rimBg, boxShadow: '0 0 55px color-mix(in oklch, var(--color-accent), transparent 55%)' }">
        <span
          v-for="b in bulbs"
          :key="b.angle"
          class="bulb"
          :style="b.style"
        ></span>

        <div
          class="wheel-rotor"
          :style="{
            transform: `rotate(${rotation}deg)`,
            borderColor: themeStyle.rim,
          }"
        >
          <svg viewBox="0 0 500 500" class="wheel-svg" aria-label="奖品幸运大转盘">
            <circle v-if="displaySlices.length === 1" cx="250" cy="250" r="240" :fill="sliceFill(0, displaySlices[0]?.giftId ?? null)" />
            <template v-else>
              <path
                v-for="(s, i) in displaySlices"
                :key="s.key"
                :d="slicePath(i)"
                :fill="sliceFill(i, s.giftId)"
                :stroke="themeStyle.rim"
                stroke-width="1.5"
              />
            </template>
            <g
              v-for="(s, i) in displaySlices"
              :key="`label-${s.key}`"
              :transform="`rotate(${(i + 0.5) * sectorDeg} 250 250)`"
            >
              <text
                x="250"
                y="72"
                text-anchor="middle"
                dominant-baseline="middle"
                :font-size="labelFont + 12"
                font-family="'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif"
              >{{ s.emoji }}</text>
              <text
                x="250"
                y="116"
                text-anchor="middle"
                dominant-baseline="middle"
                :font-size="labelFont"
                font-weight="800"
                :fill="sliceText(i, s.giftId)"
              >{{ shortLabel(s.label) }}</text>
            </g>
            <!-- 外圈分格拨柱：随盘一起转，指针扫过时真实拨动指针 -->
            <circle
              v-for="(p, i) in pegs"
              :key="`peg-${i}`"
              :cx="p.x"
              :cy="p.y"
              r="3.4"
              :fill="themeStyle.peg"
              stroke="rgb(0 0 0 / 25%)"
              stroke-width="0.8"
            />
            <circle cx="250" cy="250" r="238" fill="none" :stroke="themeStyle.rim" stroke-width="4" />
          </svg>
        </div>

        <div class="pointer-pivot">
          <div class="pointer-swing" :style="{ transform: `rotate(${pointerAngle}deg)` }">
            <div class="pointer" :style="{ background: themeStyle.hub, borderColor: themeStyle.rim }">
              <div class="pointer-tip" :style="{ borderTopColor: themeStyle.rim }"></div>
            </div>
          </div>
        </div>

        <div v-if="allSoldOut" class="soldout-badge">
          <span class="soldout-dot"></span>
          {{ noGifts ? '还没有配置礼物' : '奖池已抽空' }}
        </div>

        <button
          class="hub-btn"
          :class="{ soldout: allSoldOut }"
          :style="allSoldOut ? undefined : { background: themeStyle.hub, boxShadow: `0 0 30px var(--color-accent)` }"
          :disabled="spinning || allSoldOut"
          @click="startSpin"
        >
          <span>{{ spinning ? '好运\n旋转中' : allSoldOut ? '奖池\n已抽空' : '开始\n抽奖' }}</span>
        </button>
      </div>

      <div v-if="showPlayerInput" class="player-bar">
        <input v-model="playerInput" class="player-input" placeholder="输入上台同事姓名（选填）" maxlength="30" @keyup.enter="startSpin" />
        <button class="btn" @click="pickRandomPlayer">🎲 随机请一位</button>
      </div>

      <button
        class="spin-btn"
        :class="{ soldout: allSoldOut }"
        :disabled="spinning || allSoldOut"
        @click="startSpin"
      >
        {{
          spinning
            ? '转盘旋转中…'
            : allSoldOut
              ? noGifts
                ? '暂未配置礼物 · 请去设置添加'
                : '奖池已抽完 · 不再产生记录'
              : lastRecord
                ? '下一位 · 再抽一次'
                : '转动幸运转盘'
        }}
      </button>
      <p class="wheel-hint">
        <template v-if="allSoldOut">
          {{ noGifts ? '请在设置 → 结果与数据 中添加或补满礼物' : '礼物已全部抽完 · 可到设置 → 结果与数据 中补满库存后重新开启' }}
        </template>
        <template v-else>
          当前画面 {{ displaySlices.length }} 格 · 剩余礼物 {{ wheelStore.totalRemaining }} 份{{ wheelStore.settings.showThanks ? ` · 含 ${wheelStore.settings.thanksCount} 格谢谢参与` : '' }}
        </template>
      </p>
    </div>

    <div class="side-col">
      <Transition name="pop" mode="out-in">
        <div v-if="lastRecord" key="result" class="gift-result">
          <div class="result-glow"></div>
          <ConfettiBurst v-if="lastRecord.giftId !== null" :key="lastRecord.id" :count="20" />
          <span class="result-tag">{{ lastRecord.giftId === null ? '再接再厉' : '恭喜抽中' }}</span>
          <div class="big-emoji">{{ lastRecord.emoji }}</div>
          <h2 class="gift-name">{{ lastRecord.giftName }}</h2>
          <p v-if="lastRecord.playerName" class="winner-person">🎉 {{ lastRecord.playerName }} 的好运时刻</p>
          <p v-else class="winner-person muted">{{ settingsStore.settings.activityName }}</p>
        </div>
        <div v-else key="empty" class="gift-result empty">
          <span class="result-tag">{{ allSoldOut ? '本轮结束' : '幸运大转盘' }}</span>
          <div class="big-emoji">{{ allSoldOut ? '🏁' : '🎁' }}</div>
          <h2 class="gift-name">{{ allSoldOut ? '奖池已抽空' : '直接抽礼物' }}</h2>
          <p class="winner-person muted">
            {{ allSoldOut ? '礼物已全部送出，可到设置 → 结果与数据 补满库存' : '邀请同事上台，亲手转出好运礼品' }}
          </p>
        </div>
      </Transition>

      <div class="recent-box">
        <div class="recent-head">
          <strong>转盘领奖记录</strong>
          <span class="muted">共 {{ wheelStore.history.length }} 条</span>
          <button
            v-if="wheelStore.history.length"
            class="export-link"
            @click="exportWheelXlsx(); toast.push('转盘领奖 Excel 已导出')"
          >导出 Excel</button>
        </div>
        <div class="recent-list">
          <div v-for="r in wheelStore.history.slice(0, 30)" :key="r.id" class="recent-row">
            <span class="r-emoji">{{ r.emoji }}</span>
            <span class="r-gift">{{ r.giftName }}</span>
            <span v-if="r.playerName" class="r-person">{{ r.playerName }}</span>
            <span class="r-time muted">{{ new Date(r.timestamp).toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' }) }}</span>
          </div>
          <p v-if="wheelStore.history.length === 0" class="muted empty-tip">还没有抽奖记录，第一位幸运儿马上揭晓</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wheel-stage {
  width: min(1380px, 100%);
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(360px, 1.05fr) minmax(340px, 0.95fr);
  align-items: center;
  gap: 48px;
}
.wheel-col { display: flex; flex-direction: column; align-items: center; gap: 18px; }
.wheel-shell {
  position: relative;
  width: min(58vh, 540px);
  aspect-ratio: 1;
  border-radius: 50%;
  border: 6px solid;
  padding: 14px;
}
.bulb {
  position: absolute;
  width: 9px; height: 9px;
  margin: -4.5px 0 0 -4.5px;
  border-radius: 50%;
  background: #fff7cc;
  box-shadow: 0 0 10px #fde047;
  animation: bulb-flash 1.2s ease-in-out infinite;
}
.wheel-rotor {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  overflow: hidden;
  border: 2px solid;
  will-change: transform;
}
.wheel-svg { width: 100%; height: 100%; display: block; }
.pointer-pivot {
  position: absolute;
  left: 50%;
  top: -20px;
  width: 54px;
  height: 0;
  margin-left: -27px;
  z-index: 5;
}
.pointer-swing {
  position: relative;
  width: 54px;
  height: 54px;
  transform-origin: 27px 27px;
  will-change: transform;
}
.pointer {
  position: relative;
  width: 54px;
  height: 54px;
  border-radius: 50%;
  border: 3px solid;
  display: grid;
  place-items: center;
  box-shadow: 0 6px 20px rgb(0 0 0 / 35%);
}
.pointer-tip {
  position: absolute;
  top: 46px;
  width: 0; height: 0;
  border-left: 17px solid transparent;
  border-right: 17px solid transparent;
  border-top: 36px solid;
  filter: drop-shadow(0 4px 8px rgb(0 0 0 / 35%));
}
.hub-btn {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 112px;
  height: 112px;
  border-radius: 50%;
  border: 4px solid rgb(255 255 255 / 70%);
  color: #fff;
  font-weight: 900;
  font-size: 1.25rem;
  line-height: 1.2;
  letter-spacing: 0.12em;
  white-space: pre-line;
  z-index: 4;
  transition: transform 160ms ease;
}
.hub-btn:hover:not(:disabled) { transform: translate(-50%, -50%) scale(1.05); }
.hub-btn:disabled { cursor: default; }
.hub-btn.soldout {
  background: color-mix(in oklch, var(--color-surface-2), transparent 10%);
  border-color: color-mix(in oklch, var(--color-text-muted), transparent 45%);
  color: var(--color-text-muted);
  box-shadow: none;
}
.soldout-badge {
  position: absolute;
  left: 50%;
  bottom: -16px;
  transform: translateX(-50%);
  z-index: 6;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 18px;
  border-radius: 999px;
  border: 1px solid color-mix(in oklch, var(--color-text-muted), transparent 45%);
  background: color-mix(in oklch, var(--color-surface), transparent 8%);
  color: var(--color-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  white-space: nowrap;
  box-shadow: 0 8px 24px rgb(0 0 0 / 22%);
  backdrop-filter: blur(10px);
}
.soldout-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--color-text-muted); opacity: 0.7; }
.player-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px 8px 18px;
  border-radius: 999px;
  border: 1px solid var(--lane-border);
  background: color-mix(in oklch, var(--color-surface), transparent 25%);
  backdrop-filter: blur(10px);
}
.player-input { background: transparent; border: 0; outline: none; color: var(--color-text); width: 210px; font-size: 0.9rem; }
.player-input::placeholder { color: var(--color-text-muted); }
.spin-btn {
  padding: 16px 52px;
  border-radius: 999px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 25%);
  background: linear-gradient(135deg, var(--color-primary), color-mix(in oklch, var(--color-primary), var(--color-accent) 55%));
  color: #fff;
  font-size: 1.2rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  box-shadow: var(--glow);
  transition: transform 160ms ease, opacity 160ms ease;
}
.spin-btn:hover:not(:disabled) { transform: translateY(-2px) scale(1.02); }
.spin-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.spin-btn.soldout {
  opacity: 1;
  border-color: color-mix(in oklch, var(--color-text-muted), transparent 55%);
  background: color-mix(in oklch, var(--color-surface-2), transparent 20%);
  color: var(--color-text-muted);
  box-shadow: none;
  letter-spacing: 0.1em;
}
.wheel-hint { font-size: 0.82rem; color: var(--color-text-muted); }

.side-col { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
.gift-result {
  position: relative;
  overflow: hidden;
  text-align: center;
  padding: 28px 24px;
  border-radius: 26px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 35%);
  background: color-mix(in oklch, var(--color-surface), transparent 18%);
  backdrop-filter: blur(16px);
  box-shadow: var(--glow);
}
.gift-result.empty { opacity: 0.88; }
.result-glow {
  position: absolute;
  top: -60px; left: 50%;
  width: 240px; height: 160px;
  transform: translateX(-50%);
  background: radial-gradient(circle, color-mix(in oklch, var(--color-accent), transparent 55%), transparent 70%);
  pointer-events: none;
}
.result-tag { position: relative; z-index: 2; font-size: 0.85rem; letter-spacing: 0.3em; color: var(--color-accent); font-weight: 700; }
.big-emoji { position: relative; z-index: 2; font-family: 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif; font-size: 4.6rem; margin: 10px 0 4px; filter: drop-shadow(0 8px 24px color-mix(in oklch, var(--color-accent), transparent 50%)); animation: gift-bounce 2.4s ease-in-out infinite; }
.gift-name {
  position: relative;
  z-index: 2;
  font-size: clamp(2rem, 3.6vw, 3.2rem);
  font-weight: 900;
  letter-spacing: 0.08em;
  margin: 4px 0 8px;
  background: linear-gradient(180deg, #ffffff 12%, color-mix(in oklch, var(--color-accent), #ffffff 42%) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 20px color-mix(in oklch, var(--color-accent), transparent 66%));
}
[data-theme='minimal'] .gift-name {
  background: linear-gradient(180deg, #0f172a 10%, #1d4ed8 100%);
  -webkit-background-clip: text;
  background-clip: text;
  filter: none;
}
.winner-person { position: relative; z-index: 2; font-size: 1rem; color: var(--color-accent); font-weight: 700; }

.recent-box {
  padding: 16px 18px;
  border-radius: 20px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-surface), transparent 30%);
  backdrop-filter: blur(12px);
}
.recent-head { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; font-size: 0.9rem; }
.recent-head .muted { font-size: 0.78rem; }
.export-link { margin-left: auto; border: 0; background: transparent; color: var(--color-accent); font-weight: 700; font-size: 0.8rem; }
.recent-list { max-height: 220px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
.recent-row {
  display: flex; align-items: center; gap: 10px;
  padding: 7px 12px;
  border-radius: 10px;
  background: color-mix(in oklch, var(--color-bg), transparent 30%);
  font-size: 0.88rem;
}
.r-emoji { font-size: 1.15rem; font-family: 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif; }
.r-gift { font-weight: 700; }
.r-person { margin-left: auto; font-size: 0.8rem; color: var(--color-accent); font-weight: 700; }
.r-time { font-size: 0.74rem; font-family: var(--font-number); }
.r-person + .r-time { margin-left: 8px; }
.empty-tip { font-size: 0.82rem; padding: 10px 0; text-align: center; }

.pop-enter-active { animation: pop-in 520ms cubic-bezier(0.16, 1, 0.3, 1); }
.pop-leave-active { transition: opacity 160ms ease; }
.pop-leave-to { opacity: 0; }
@keyframes pop-in { from { opacity: 0; transform: scale(0.9) translateY(16px); } to { opacity: 1; transform: scale(1) translateY(0); } }
@keyframes gift-bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
@keyframes bulb-flash { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@media (max-width: 960px) {
  .wheel-stage { grid-template-columns: 1fr; gap: 24px; }
}
</style>

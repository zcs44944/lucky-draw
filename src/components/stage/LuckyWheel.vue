<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { WheelRecord } from '@/types'
import { useWheelStore } from '@/stores/wheel'
import { useParticipantStore } from '@/stores/participant'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { useAudio } from '@/composables/useAudio'
import { useTheme } from '@/composables/useTheme'
import { randomInt } from '@/composables/useRandom'
import { buildWheelSlices, computeTargetRotation, landedSliceIndex, pickWheelIndex } from '@/utils/wheelCore'
import { exportWheelXlsx } from '@/utils/io'

const wheelStore = useWheelStore()
const participantStore = useParticipantStore()
const settingsStore = useSettingsStore()
const toast = useToast()
const audio = useAudio()
const theme = useTheme()

const rotation = ref(0)
const spinning = ref(false)
const durationMs = ref(0)
const lastRecord = ref<WheelRecord | null>(null)
const playerInput = ref('')
let stopTimer = 0

const slices = computed(() => buildWheelSlices(wheelStore.gifts, wheelStore.settings))
const sectorDeg = computed(() => 360 / Math.max(1, slices.value.length))
const labelFont = computed(() => (slices.value.length > 14 ? 12 : slices.value.length > 9 ? 14 : 16))
const maxLabelChars = computed(() => (slices.value.length > 12 ? 4 : 6))
const showPlayerInput = computed(() => wheelStore.settings.recordPlayer && !spinning.value)
const allSoldOut = computed(() => wheelStore.totalRemaining === 0 && !wheelStore.settings.showThanks)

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

function startSpin(): void {
  if (spinning.value) return
  if (slices.value.length === 0) return
  if (allSoldOut.value) {
    toast.error('转盘上的礼物已经全部抽完啦，可在设置里补满库存')
    return
  }
  const spinList = [...slices.value]
  const targetIndex = pickWheelIndex(spinList.length)
  const jitter = randomInt(1000) / 1000 - 0.5
  const ratio = jitter * 0.44 // [-0.22, 0.22]
  const target = computeTargetRotation(rotation.value, targetIndex, spinList.length, 5 + randomInt(3), ratio)

  spinning.value = true
  durationMs.value = wheelStore.settings.spinDurationMs
  void audio.startCustom()
  audio.playTick()
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      rotation.value = target
    })
  })

  window.clearTimeout(stopTimer)
  stopTimer = window.setTimeout(() => {
    const landedIdx = landedSliceIndex(rotation.value, spinList.length)
    const slice = spinList[landedIdx] ?? spinList[targetIndex]
    try {
      const record = wheelStore.commitResult(slice, playerInput.value)
      lastRecord.value = record
      playerInput.value = ''
      spinning.value = false
      audio.playWin()
    } catch (error) {
      spinning.value = false
      toast.error(error instanceof Error ? error.message : '抽奖失败')
    }
  }, wheelStore.settings.spinDurationMs)
}

function onKeydown(e: KeyboardEvent) {
  const target = e.target as HTMLElement | null
  if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
  if (e.code === 'Space') {
    e.preventDefault()
    startSpin()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  const params = new URLSearchParams(window.location.search)
  if (params.get('demo') === '1' && params.get('preview') === 'wheel-result') {
    const gift = wheelStore.gifts.find((g) => g.remaining > 0)
    if (gift) {
      lastRecord.value = {
        id: 'preview',
        giftId: gift.id,
        giftName: gift.name,
        emoji: gift.emoji,
        playerName: wheelStore.settings.recordPlayer ? '张三' : undefined,
        timestamp: Date.now(),
      }
    }
  }
})
onBeforeUnmount(() => {
  window.clearTimeout(stopTimer)
  window.removeEventListener('keydown', onKeydown)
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
            transitionDuration: `${durationMs}ms`,
            borderColor: themeStyle.rim,
          }"
        >
          <svg viewBox="0 0 500 500" class="wheel-svg" aria-label="奖品幸运大转盘">
            <circle v-if="slices.length === 1" cx="250" cy="250" r="240" :fill="sliceFill(0, slices[0].giftId)" />
            <template v-else>
              <path
                v-for="(s, i) in slices"
                :key="s.key"
                :d="slicePath(i)"
                :fill="sliceFill(i, s.giftId)"
                :stroke="themeStyle.rim"
                stroke-width="1.5"
              />
            </template>
            <g
              v-for="(s, i) in slices"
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
            <circle cx="250" cy="250" r="238" fill="none" :stroke="themeStyle.rim" stroke-width="4" />
          </svg>
        </div>

        <div class="pointer" :class="{ shaking: spinning }" :style="{ background: themeStyle.hub, borderColor: themeStyle.rim }">
          <div class="pointer-tip" :style="{ borderTopColor: themeStyle.rim }"></div>
        </div>

        <button
          class="hub-btn"
          :style="{ background: themeStyle.hub, boxShadow: `0 0 30px var(--color-accent)` }"
          :disabled="spinning || allSoldOut"
          @click="startSpin"
        >
          <span>{{ spinning ? '好运\n旋转中' : '开始\n抽奖' }}</span>
        </button>
      </div>

      <div v-if="showPlayerInput" class="player-bar">
        <input v-model="playerInput" class="player-input" placeholder="输入上台同事姓名（选填）" maxlength="30" @keyup.enter="startSpin" />
        <button class="btn" @click="pickRandomPlayer">🎲 随机请一位</button>
      </div>

      <button
        class="spin-btn"
        :disabled="spinning || allSoldOut"
        @click="startSpin"
      >
        {{ spinning ? '转盘旋转中…' : allSoldOut ? '礼物已抽完 · 请去补库存' : lastRecord ? '下一位 · 再抽一次' : '转动幸运转盘' }}
      </button>
      <p class="wheel-hint">
        共 {{ slices.length }} 格 · 剩余礼物 {{ wheelStore.totalRemaining }} 份{{ wheelStore.settings.showThanks ? ' · 含 1 格谢谢参与' : '' }}
      </p>
    </div>

    <div class="side-col">
      <Transition name="pop" mode="out-in">
        <div v-if="lastRecord" key="result" class="gift-result">
          <div class="result-glow"></div>
          <span class="result-tag">{{ lastRecord.giftId === null ? '再接再厉' : '恭喜抽中' }}</span>
          <div class="big-emoji">{{ lastRecord.emoji }}</div>
          <h2 class="gift-name">{{ lastRecord.giftName }}</h2>
          <p v-if="lastRecord.playerName" class="winner-person">🎉 {{ lastRecord.playerName }} 的好运时刻</p>
          <p v-else class="winner-person muted">{{ settingsStore.settings.activityName }}</p>
        </div>
        <div v-else key="empty" class="gift-result empty">
          <span class="result-tag">幸运大转盘</span>
          <div class="big-emoji">🎁</div>
          <h2 class="gift-name">直接抽礼物</h2>
          <p class="winner-person muted">邀请同事上台，亲手转出好运礼品</p>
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
  transition-property: transform;
  transition-timing-function: cubic-bezier(0.1, 0.82, 0.12, 1);
  will-change: transform;
}
.wheel-svg { width: 100%; height: 100%; display: block; }
.pointer {
  position: absolute;
  left: 50%;
  top: -20px;
  width: 54px;
  height: 54px;
  margin-left: -27px;
  border-radius: 50%;
  border: 3px solid;
  z-index: 5;
  display: grid;
  place-items: center;
  box-shadow: 0 6px 20px rgb(0 0 0 / 35%);
}
.pointer-tip {
  position: absolute;
  top: 44px;
  width: 0; height: 0;
  border-left: 17px solid transparent;
  border-right: 17px solid transparent;
  border-top: 34px solid;
  filter: drop-shadow(0 4px 8px rgb(0 0 0 / 35%));
}
.pointer.shaking { animation: pointer-shake 0.18s ease-in-out infinite; }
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
.result-tag { position: relative; font-size: 0.85rem; letter-spacing: 0.3em; color: var(--color-accent); font-weight: 700; }
.big-emoji { position: relative; font-family: 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif; font-size: 4.6rem; margin: 10px 0 4px; filter: drop-shadow(0 8px 24px color-mix(in oklch, var(--color-accent), transparent 50%)); animation: gift-bounce 2.4s ease-in-out infinite; }
.gift-name {
  position: relative;
  font-size: clamp(2rem, 3.6vw, 3.2rem);
  font-weight: 900;
  letter-spacing: 0.08em;
  margin: 4px 0 8px;
  color: var(--color-text);
}
.winner-person { position: relative; font-size: 1rem; color: var(--color-accent); font-weight: 700; }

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
.r-emoji { font-size: 1.15rem; }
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
@keyframes pointer-shake { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-14deg); } }
@media (max-width: 960px) {
  .wheel-stage { grid-template-columns: 1fr; gap: 24px; }
}
</style>

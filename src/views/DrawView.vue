<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Prize, RevealMode } from '@/types'
import { useDrawStore } from '@/stores/draw'
import { usePrizeStore } from '@/stores/prize'
import { useParticipantStore } from '@/stores/participant'
import { useDrawHistoryStore, historyId } from '@/stores/drawHistory'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { useAudio } from '@/composables/useAudio'
import ParticleBurst from '@/components/draw/ParticleBurst.vue'
import WinnerBoard from '@/components/draw/WinnerBoard.vue'

const drawStore = useDrawStore()
const prizeStore = usePrizeStore()
const participantStore = useParticipantStore()
const historyStore = useDrawHistoryStore()
const settingsStore = useSettingsStore()
const toast = useToast()
const audio = useAudio()

const selectedPrizeId = ref<string>('')
const bigScreen = ref(false)
const boardRef = ref<InstanceType<typeof WinnerBoard> | null>(null)

const activePrize = computed<Prize | null>(
  () => prizeStore.sorted.find((p) => p.id === selectedPrizeId.value) ?? prizeStore.sorted[0] ?? null,
)
const precheck = computed(() => (activePrize.value ? drawStore.validate(activePrize.value) : '请先添加奖项与参与者'))

watch(
  () => prizeStore.sorted.map((p) => p.id).join(','),
  () => {
    if (!selectedPrizeId.value || !prizeStore.sorted.some((p) => p.id === selectedPrizeId.value)) {
      selectedPrizeId.value = prizeStore.sorted[0]?.id ?? ''
    }
  },
  { immediate: true },
)

async function startDraw() {
  if (!activePrize.value || drawStore.isDrawing) return
  try {
    drawStore.clearCurrent()
    audio.startBgm()
    await drawStore.executeDraw(activePrize.value, () => void audio.playTick())
    void audio.playWin()
    if (drawStore.revealMode === 'sequential') boardRef.value?.revealNext()
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '抽奖失败')
  }
}

function onKeydown(e: KeyboardEvent) {
  const target = e.target as HTMLElement | null
  if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
  if (e.code === 'Space' && activePrize.value && !drawStore.isDrawing) {
    e.preventDefault()
    void startDraw()
  }
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

function setMode(mode: RevealMode) {
  drawStore.setRevealMode(mode)
  if (drawStore.currentResult && mode === 'simultaneous') boardRef.value?.revealNext()
}

async function replay(entry: (typeof historyStore.items)[number]) {
  await drawStore.replay(entry)
  if (drawStore.revealMode === 'sequential') boardRef.value?.revealNext()
}

function confirmClearHistory() {
  if (window.confirm('确定清空全部抽奖历史吗？中奖名单将不可恢复（参与者名单不受影响）。')) {
    historyStore.clear()
  }
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}
</script>

<template>
  <div class="draw-view" :class="{ 'big-screen': bigScreen }">
    <div class="hero card" :class="{ rolling: drawStore.phase === 'rolling' }">
      <ParticleBurst :active="drawStore.phase === 'revealed'" />
      <div class="row between">
        <div>
          <div class="eyebrow">{{ settingsStore.settings.activityName }}</div>
          <h1 class="hero-title">{{ activePrize ? activePrize.name : '🎉 LuckyDraw' }}</h1>
          <p class="muted">{{ activePrize?.description || '请在「名单与奖项」中配置奖项' }}</p>
        </div>
        <button class="btn" @click="bigScreen = !bigScreen">
          {{ bigScreen ? '退出大屏' : '🖥️ 大屏 16:9' }}
        </button>
      </div>

      <div class="stage-display">
        <div v-if="drawStore.phase === 'rolling'" class="rolling-name">{{ drawStore.rollingText }}</div>
        <div v-else-if="drawStore.phase === 'revealed'" class="stage-caption">🎊 恭喜以下中奖者 🎊</div>
        <div v-else class="stage-idle">
          <span>✦</span>
          <p>准备就绪 · {{ participantStore.items.length }} 人参与</p>
        </div>
      </div>

      <div class="row between" style="margin-top: 14px">
        <div class="row">
          <label class="muted" style="font-size: 0.82rem">揭晓方式</label>
          <select
            class="select mode-select"
            :value="drawStore.revealMode"
            :disabled="drawStore.isDrawing"
            @change="setMode(($event.target as HTMLSelectElement).value as RevealMode)"
          >
            <option value="simultaneous">同时揭晓</option>
            <option value="sequential">逐个揭晓</option>
          </select>
        </div>
        <button class="btn btn-primary start-btn" :disabled="drawStore.isDrawing || !!precheck" @click="startDraw">
          {{ drawStore.isDrawing ? '🎲 抽奖中…' : '🎲 开始抽奖 (Space)' }}
        </button>
      </div>
      <p v-if="precheck" class="muted precheck">{{ precheck }}</p>
      <p v-if="drawStore.isDrawing" class="muted precheck">🔒 抽奖进行中，请勿刷新页面，状态锁将在抽奖结束后自动释放</p>
    </div>

    <div class="grid-2" style="margin-top: 18px">
      <section class="card">
        <div class="row between" style="margin-bottom: 12px">
          <h2 class="card-title" style="margin: 0">🏅 中奖结果</h2>
          <button
            class="btn"
            :disabled="!drawStore.currentResult"
            @click="boardRef?.exportImage()"
          >📸 导出截图</button>
        </div>
        <WinnerBoard ref="boardRef" :result="drawStore.currentResult" :mode="drawStore.revealMode" />
      </section>

      <section class="card">
        <h2 class="card-title">🎯 选择奖项</h2>
        <div class="prize-tabs">
          <button
            v-for="(prize, i) in prizeStore.sorted"
            :key="prize.id"
            class="prize-tab"
            :class="{ active: activePrize?.id === prize.id }"
            :disabled="drawStore.isDrawing"
            @click="selectedPrizeId = prize.id"
          >
            <span>{{ i + 1 }}. {{ prize.name }}</span>
            <small>{{ prize.count }} 名</small>
          </button>
          <p v-if="prizeStore.sorted.length === 0" class="muted">暂无奖项，请先到「名单与奖项」添加</p>
        </div>
      </section>
    </div>

    <section class="card" style="margin-top: 18px">
      <div class="row between" style="margin-bottom: 12px">
        <h2 class="card-title" style="margin: 0">🕘 抽奖历史 ({{ historyStore.items.length }})</h2>
        <button
          class="btn btn-danger"
          :disabled="historyStore.items.length === 0 || drawStore.isDrawing"
          @click="confirmClearHistory"
        >清空历史</button>
      </div>
      <div class="history-list">
        <div v-for="entry in historyStore.items" :key="historyId(entry)" class="history-row">
          <div class="history-info">
            <strong>{{ entry.activityName }} · {{ entry.prizeName }}</strong>
            <span class="muted">{{ formatTime(entry.timestamp) }}</span>
            <span class="muted">{{ entry.winners.map((w) => w.name).join('、') }}</span>
          </div>
          <div class="row">
            <button class="btn" :disabled="drawStore.isDrawing" @click="replay(entry)">▶ 重放</button>
            <button class="btn btn-danger" @click="historyStore.remove(historyId(entry))">删除</button>
          </div>
        </div>
        <p v-if="historyStore.items.length === 0" class="muted">暂无历史记录</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.draw-view { container-type: inline-size; }
.eyebrow { font-size: 0.78rem; letter-spacing: 0.16em; color: var(--color-accent); text-transform: uppercase; }
.hero { position: relative; overflow: hidden; text-align: center; padding: 28px; }
.hero > .row:first-child { text-align: left; }
.hero-title { font-size: clamp(2rem, 5cqi, 3.6rem); font-weight: 900; letter-spacing: 0.05em; }
.stage-display {
  min-height: 220px;
  display: grid;
  place-items: center;
  margin-top: 16px;
  border-radius: 18px;
  border: 1px solid var(--color-border);
  background:
    radial-gradient(circle at 50% 50%, color-mix(in oklch, var(--color-primary), transparent 55%), transparent 70%),
    color-mix(in oklch, var(--color-bg), transparent 15%);
}
.rolling-name {
  font-size: clamp(2.6rem, 8cqi, 5.5rem);
  font-weight: 900;
  color: var(--color-accent);
  text-shadow: 0 0 32px color-mix(in oklch, var(--color-accent), transparent 50%);
  animation: pulse var(--anim-duration-fast) ease-in-out infinite alternate;
}
.stage-caption { font-size: clamp(1.5rem, 4cqi, 2.5rem); font-weight: 800; }
.stage-idle { color: var(--color-text-muted); }
.stage-idle span { display: block; font-size: 3rem; color: var(--color-accent); opacity: 0.7; }
.mode-select { width: auto; }
.start-btn { padding: 12px 28px; font-size: 1rem; }
.precheck { font-size: 0.78rem; margin-top: 8px; }
.prize-tabs { display: flex; flex-wrap: wrap; gap: 10px; }
.prize-tab {
  flex: 1 1 140px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-bg), transparent 25%);
  transition: transform var(--anim-duration-fast);
}
.prize-tab:hover:not(:disabled) { transform: translateY(-2px); }
.prize-tab.active {
  border-color: var(--color-accent);
  background: color-mix(in oklch, var(--color-primary), transparent 65%);
}
.prize-tab small { color: var(--color-text-muted); }
.history-list { display: flex; flex-direction: column; gap: 8px; max-height: 320px; overflow: auto; }
.history-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-bg), transparent 25%);
}
.history-info { display: flex; flex-direction: column; gap: 2px; font-size: 0.84rem; }
.big-screen .stage-display { min-height: 46cqi; }
@keyframes pulse {
  from { opacity: 0.86; transform: scale(0.99); }
  to { opacity: 1; transform: scale(1.01); }
}
</style>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import StageBackdrop from '@/components/stage/StageBackdrop.vue'
import OrbStage from '@/components/stage/OrbStage.vue'
import FinalBoard from '@/components/stage/FinalBoard.vue'
import LuckyWheel from '@/components/stage/LuckyWheel.vue'
import { useDrawStore } from '@/stores/draw'
import { usePrizeStore } from '@/stores/prize'
import { useParticipantStore } from '@/stores/participant'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { useAudio } from '@/composables/useAudio'

const router = useRouter()
const drawStore = useDrawStore()
const prizeStore = usePrizeStore()
const participantStore = useParticipantStore()
const settingsStore = useSettingsStore()
const toast = useToast()
const audio = useAudio()
const errorText = ref('')
const mode = ref<'roster' | 'wheel'>(new URLSearchParams(window.location.search).get('mode') === 'wheel' ? 'wheel' : 'roster')

function setMode(next: 'roster' | 'wheel') {
  if (drawStore.isDrawing) return
  mode.value = next
}

const active = computed(() =>
  ['rolling', 'revealing', 'paused'].includes(drawStore.phase),
)
const currentIndex = computed(() =>
  Math.max(0, prizeStore.sorted.findIndex((p) => p.id === drawStore.currentPrize?.id)),
)
const precheck = computed(() => drawStore.precheck())

async function start() {
  if (drawStore.isDrawing) return
  if (precheck.value) {
    errorText.value = precheck.value
    toast.error(precheck.value)
    return
  }
  errorText.value = ''
  void audio.startCustom()
  try {
    await drawStore.runAll({
      onTick: () => audio.playTick(),
      onWinnerReveal: () => audio.playWin(),
    })
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '抽奖失败')
  }
}

function onKeydown(e: KeyboardEvent) {
  const target = e.target as HTMLElement | null
  if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
  if (e.code === 'Space') {
    if (drawStore.phase === 'paused') {
      e.preventDefault()
      drawStore.continueDraw()
    } else if (!drawStore.isDrawing && drawStore.phase !== 'finished') {
      e.preventDefault()
      void start()
    }
  }
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="stage-page">
    <StageBackdrop :energetic="active" />

    <div class="stage-content">
      <header class="stage-top">
        <span class="brand-name">{{ settingsStore.settings.activityName || 'LuckyDraw' }}</span>
        <div class="mode-switch">
          <button :class="{ active: mode === 'roster' }" :disabled="drawStore.isDrawing" @click="setMode('roster')">名单抽奖</button>
          <button :class="{ active: mode === 'wheel' }" :disabled="drawStore.isDrawing" @click="setMode('wheel')">幸运大转盘</button>
        </div>
        <button class="settings-entry" title="设置" @click="router.push('/settings')">⚙️ 设置</button>
      </header>

      <main v-if="mode === 'wheel'" class="playing">
        <LuckyWheel />
      </main>

      <!-- 待机：只留一个开始按钮 -->
      <main v-else-if="drawStore.phase === 'idle'" class="idle">
        <div class="eyebrow">LUCKY DRAW · GRAND STAGE</div>
        <h1 class="stage-title">{{ settingsStore.settings.activityName || '年会抽奖' }}</h1>
        <p class="stage-sub">
          {{ participantStore.items.length }} 位参与者 · {{ prizeStore.sorted.length }} 个奖项按排名依次抽取
        </p>
        <button class="start-btn" :disabled="!!precheck" @click="start">
          <span class="start-glow"></span>
          开始抽奖
        </button>
        <p v-if="precheck" class="error-text">{{ precheck }}</p>
        <p v-else class="hint">按 Space 也可开始 · 每个奖项抽完暂停，主持人按「继续抽奖」控场</p>
      </main>

      <!-- 圈内碰撞 / 逐个揭晓 -->
      <main v-else-if="active" class="playing">
        <OrbStage
          :prize="drawStore.currentPrize"
          :pool="drawStore.rollingPool"
          :result="drawStore.currentResult"
          :revealed="drawStore.revealedCount"
          :phase="drawStore.phase"
          :prize-index="currentIndex"
          :prize-total="prizeStore.sorted.length"
        />
        <button
          v-if="drawStore.phase === 'paused'"
          class="btn btn-primary"
          @click="drawStore.continueDraw()"
        >
          继续抽奖
        </button>
      </main>

      <!-- 全部结束：按奖项排名的中奖名单 -->
      <main v-else-if="drawStore.phase === 'finished'" class="finished">
        <FinalBoard @restart="drawStore.clearRun()" />
      </main>
    </div>
  </div>
</template>

<style scoped>
.stage-page { position: relative; min-height: 100vh; overflow: hidden; }
.stage-content {
  position: relative;
  z-index: 2;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 22px 32px 32px;
}
.stage-top { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.mode-switch {
  display: inline-flex;
  padding: 4px;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-surface), transparent 25%);
  backdrop-filter: blur(10px);
}
.mode-switch button {
  border: 0;
  background: transparent;
  color: var(--color-text-muted);
  padding: 7px 20px;
  border-radius: 999px;
  font-size: 0.88rem;
  font-weight: 700;
  transition: background var(--anim-duration-fast), color var(--anim-duration-fast);
}
.mode-switch button.active {
  background: color-mix(in oklch, var(--color-accent), transparent 78%);
  color: var(--color-accent);
}
.mode-switch button:disabled { opacity: 0.45; cursor: not-allowed; }
.brand-name { font-size: 0.9rem; letter-spacing: 0.12em; color: var(--color-text-muted); }
.settings-entry {
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-surface), transparent 30%);
  color: var(--color-text-muted);
  font-size: 0.85rem;
  transition: transform var(--anim-duration-fast), color var(--anim-duration-fast);
}
.settings-entry:hover { transform: translateY(-1px); color: var(--color-text); }

.idle {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 18px;
}
.eyebrow {
  font-family: var(--font-number);
  font-size: 0.8rem;
  letter-spacing: 0.4em;
  color: var(--color-accent);
}
.stage-title {
  font-size: var(--stage-title-size);
  font-weight: 900;
  letter-spacing: 0.06em;
  line-height: 1.15;
  text-shadow: var(--glow);
}
.stage-sub { color: var(--color-text-muted); font-size: 1.05rem; letter-spacing: 0.06em; }
.start-btn {
  position: relative;
  margin-top: 24px;
  padding: 20px 76px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 20%);
  border-radius: 999px;
  background: linear-gradient(135deg, var(--color-primary), color-mix(in oklch, var(--color-primary), var(--color-accent) 55%));
  color: #fff;
  font-size: 1.4rem;
  font-weight: 800;
  letter-spacing: 0.2em;
  box-shadow: var(--glow);
  overflow: hidden;
  transition: transform var(--anim-duration-fast), opacity var(--anim-duration-fast);
}
.start-btn:hover:not(:disabled) { transform: scale(1.04); }
.start-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.start-glow {
  position: absolute;
  inset: -40%;
  background: linear-gradient(90deg, transparent, rgb(255 255 255 / 25%), transparent);
  animation: sheen 3.2s ease-in-out infinite;
}
.hint { font-size: 0.8rem; color: var(--color-text-muted); }
.error-text { color: var(--color-danger); font-size: 0.9rem; max-width: 600px; }

.playing {
  flex: 1;
  width: min(1300px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
}
.prize-banner { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; justify-content: center; }
.step-tag {
  font-family: var(--font-number);
  font-size: 0.78rem;
  letter-spacing: 0.12em;
  color: var(--color-accent);
  padding: 4px 12px;
  border: 1px solid var(--lane-border);
  border-radius: 999px;
}
.prize-title { font-size: clamp(1.8rem, 4vw, 3.2rem); font-weight: 900; letter-spacing: 0.08em; }
.prize-desc { color: var(--color-text-muted); }
.count-tag { font-size: 0.86rem; color: var(--color-accent); }
.finished { flex: 1; display: grid; place-items: center; }
@keyframes sheen { from { transform: translateX(-80%); } to { transform: translateX(80%); } }
</style>

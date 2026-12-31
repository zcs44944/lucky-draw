<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import StageBackdrop from '@/components/stage/StageBackdrop.vue'
import IdleHero from '@/components/stage/IdleHero.vue'
import OrbStage from '@/components/stage/OrbStage.vue'
import FinalBoard from '@/components/stage/FinalBoard.vue'
import LuckyWheel from '@/components/stage/LuckyWheel.vue'
import IntroStage from '@/components/stage/IntroStage.vue'
import CelebrationOverlay from '@/components/stage/CelebrationOverlay.vue'
import { useDrawStore } from '@/stores/draw'
import { usePrizeStore } from '@/stores/prize'
import { useParticipantStore } from '@/stores/participant'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { useAudio } from '@/composables/useAudio'
import { useTheme } from '@/composables/useTheme'
import { useIntro } from '@/composables/useIntro'

const router = useRouter()
const drawStore = useDrawStore()
const prizeStore = usePrizeStore()
const participantStore = useParticipantStore()
const settingsStore = useSettingsStore()
const toast = useToast()
const audio = useAudio()
const theme = useTheme()
const intro = useIntro()

const urlParams = new URLSearchParams(window.location.search)
const forceIntro = urlParams.get('intro') === '1'
const skipIntroParam =
  urlParams.get('skipintro') === '1' || urlParams.get('mode') === 'wheel' || Boolean(urlParams.get('preview'))
const demoEntry = urlParams.get('demo') === '1'
/** 抽奖页任意点击 / 空格时触发蓝星绽放或红金烟花秀 */
const celebrationSeq = ref(0)
/** 中奖者特写停留期间保持常驻庆祝（星星 / 烟花不时被特写遮挡） */
const closeupActive = ref(false)
const showIntro = ref(
  forceIntro || (settingsStore.settings.introEnabled && !intro.introDismissed.value && !demoEntry && !skipIntroParam),
)

function enterStage() {
  intro.markIntroSeen()
  showIntro.value = false
}

const routeParams = new URLSearchParams(window.location.search)
const mode = ref<'roster' | 'wheel'>(routeParams.get('mode') === 'wheel' ? 'wheel' : 'roster')
const isFullscreen = ref(false)
const active = computed(() => ['rolling', 'revealing', 'paused'].includes(drawStore.phase))
const currentIndex = computed(() => Math.max(0, prizeStore.sorted.findIndex((p) => p.id === drawStore.currentPrize?.id)))
const nextPrizeName = computed(() => prizeStore.sorted[currentIndex.value + 1]?.name ?? '')
const isLastPrize = computed(() => currentIndex.value >= prizeStore.sorted.length - 1)
const precheck = computed(() => drawStore.precheck())

const continueHint = computed(() => {
  if (drawStore.pauseKind === 'winner' && drawStore.currentPrize) {
    return '幸运继续 · 即将揭晓下一位'
  }
  if (isLastPrize.value) return '全部奖项已抽完 · 查看完整中奖名单'
  return `下一项：${nextPrizeName.value}`
})

async function start() {
  if (drawStore.isDrawing) return
  if (precheck.value) return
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

function onMainAction() {
  if (mode.value === 'wheel') return
  if (drawStore.phase === 'paused') {
    audio.playTick()
    drawStore.continueDraw()
    return
  }
  if (drawStore.phase === 'idle') void start()
}

/** 抽奖页面任意位置点击都触发庆祝特效（包括按钮、空白处、舞台） */
function onStageClick() {
  if (showIntro.value) return
  celebrationSeq.value += 1
}

function setMode(next: 'roster' | 'wheel') {
  if (drawStore.isDrawing) return
  mode.value = next
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    toast.push('当前浏览器或环境不支持一键全屏，可按 F11 手动全屏', 'info', 3500)
  }
}

function onFullscreenChange() {
  isFullscreen.value = !!document.fullscreenElement
}

function onKeydown(e: KeyboardEvent) {
  if (showIntro.value || mode.value === 'wheel') return
  const target = e.target as HTMLElement | null
  if (e.repeat || drawStore.isDrawing && drawStore.phase !== 'paused') return
  if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) return
  if (e.code === 'Space' && (drawStore.phase === 'paused' || (drawStore.phase === 'idle' && !drawStore.isDrawing))) {
    e.preventDefault()
    celebrationSeq.value += 1
    onMainAction()
  }
}

watch(
  () => drawStore.phase,
  (phase) => {
    if (phase === 'finished' || phase === 'idle') closeupActive.value = false
    if (phase === 'finished') audio.stopCustom()
  },
)

onMounted(() => {
  // 抽奖大屏锁定页面滚动，全屏投屏时不出现滚动条
  document.documentElement.classList.add('stage-lock')
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('fullscreenchange', onFullscreenChange)
})
onBeforeUnmount(() => {
  document.documentElement.classList.remove('stage-lock')
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  audio.stopCustom()
  if (drawStore.isDrawing) drawStore.reset()
})
</script>

<template>
  <div class="stage-page" @click="onStageClick">
    <StageBackdrop v-if="!showIntro" :energetic="active || mode === 'wheel'" />

    <CelebrationOverlay
      v-if="!showIntro && theme.current.value !== 'minimal'"
      :theme="theme.current.value"
      :burst-seq="celebrationSeq"
      :continuous="drawStore.phase === 'finished' || closeupActive"
    />

    <Transition name="intro-out">
      <IntroStage v-if="showIntro" @enter="enterStage" />
    </Transition>

    <div v-if="!showIntro" class="stage-content">
      <header class="stage-top">
        <div class="brand-block">
          <img v-if="theme.logoUrl.value" :src="theme.logoUrl.value" class="brand-logo" alt="活动 Logo" />
          <div class="brand-text">
            <strong class="brand-title" :title="settingsStore.settings.activityName">{{ settingsStore.settings.activityName || 'LuckyDraw' }}</strong>
            <span class="brand-sub">LUCKY DRAW · ANNUAL GALA</span>
          </div>
        </div>

        <div class="mode-switch" role="tablist" aria-label="抽奖模式切换">
          <button :class="{ active: mode === 'roster' }" :disabled="drawStore.isDrawing" @click="setMode('roster')">名单抽奖</button>
          <button :class="{ active: mode === 'wheel' }" :disabled="drawStore.isDrawing" @click="setMode('wheel')">幸运大转盘</button>
        </div>

        <div class="top-actions">
          <button class="pill-btn" :title="isFullscreen ? '退出全屏' : '全屏投屏'" @click="toggleFullscreen">
            {{ isFullscreen ? '退出全屏' : '⛶ 全屏' }}
          </button>
          <button
            class="pill-btn"
            :disabled="drawStore.isDrawing"
            :title="drawStore.isDrawing ? '抽奖进行中，结束后再修改设置' : '打开设置'"
            @click="router.push('/settings')"
          >
            ⚙ 设置
          </button>
        </div>
      </header>

      <main v-if="mode === 'wheel'" class="playing wheel-mode">
        <LuckyWheel />
      </main>

      <IdleHero
        v-else-if="drawStore.phase === 'idle'"
        :activity-name="settingsStore.settings.activityName"
        :participant-count="participantStore.items.length"
        :prize-count="prizeStore.sorted.length"
        :precheck="precheck"
        @start="start"
      />

      <main v-else-if="active" class="playing">
        <OrbStage
          :prize="drawStore.currentPrize"
          :pool="drawStore.rollingPool"
          :result="drawStore.currentResult"
          :revealed="drawStore.revealedCount"
          :phase="drawStore.phase"
          :pause-kind="drawStore.pauseKind"
          :prize-index="currentIndex"
          :prize-total="prizeStore.sorted.length"
          :spotlight-id="drawStore.spotlightId"
          :launch-signal="drawStore.launchSignal"
          @closeup-change="closeupActive = $event"
        />

        <div class="host-dock">
          <Transition name="dock" mode="out-in">
            <button
              v-if="drawStore.phase === 'paused'"
              key="continue"
              class="continue-pill"
              @click="onMainAction"
            >
              <span class="continue-label">{{ drawStore.pauseKind === 'prize' && isLastPrize ? '查看中奖名单' : '继续抽奖' }}</span>
              <small class="continue-sub">{{ continueHint }}</small>
            </button>
            <div v-else key="rolling" class="rolling-pill">
              <i class="live-dot"></i>
              <span v-if="drawStore.phase === 'rolling'">正在圈内碰撞抽取「{{ drawStore.currentPrize?.name }}」…</span>
              <span v-else-if="drawStore.spotlightId">幸运之光已锁定，即将揭晓…</span>
              <span v-else>幸运光牌飞出中…</span>
            </div>
          </Transition>
        </div>
      </main>

      <main v-else class="finished">
        <FinalBoard @restart="drawStore.clearRun()" />
      </main>
    </div>
  </div>
</template>

<style scoped>
.stage-page {
  position: relative;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
}
.stage-content {
  position: relative;
  z-index: 2;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 18px 34px 22px;
  overflow: hidden;
}
.stage-top {
  position: relative;
  z-index: 260;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
}
.brand-block { display: flex; align-items: center; gap: 12px; min-width: 0; }
.brand-logo {
  height: 42px;
  max-width: 58px;
  object-fit: contain;
  padding: 4px 6px;
  border-radius: 11px;
  background: color-mix(in oklch, var(--color-surface), transparent 45%);
  border: 1px solid var(--color-border);
  backdrop-filter: blur(10px);
  flex-shrink: 0;
}
.brand-text { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.brand-title {
  font-size: 0.98rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  max-width: min(30vw, 380px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.brand-sub { font-family: var(--font-number); font-size: 0.62rem; letter-spacing: 0.2em; color: var(--color-text-muted); }
.top-actions { justify-self: end; display: flex; align-items: center; gap: 10px; }
.pill-btn {
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-surface), transparent 35%);
  backdrop-filter: blur(10px);
  color: var(--color-text-muted);
  font-size: 0.84rem;
  transition: transform var(--anim-duration-fast), color var(--anim-duration-fast), border-color var(--anim-duration-fast);
}
.pill-btn:hover:not(:disabled) { color: var(--color-text); border-color: var(--color-accent); transform: translateY(-1px); }
.pill-btn:disabled { opacity: 0.42; cursor: not-allowed; }

.mode-switch {
  display: inline-flex;
  padding: 4px;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-surface), transparent 30%);
  backdrop-filter: blur(14px);
  box-shadow: 0 4px 24px rgb(0 0 0 / 12%);
}
.mode-switch button {
  border: 0;
  background: transparent;
  color: var(--color-text-muted);
  padding: 8px 22px;
  border-radius: 999px;
  font-size: 0.88rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  transition: background var(--anim-duration-fast), color var(--anim-duration-fast);
}
.mode-switch button.active {
  background: linear-gradient(135deg, var(--color-primary), color-mix(in oklch, var(--color-primary), var(--color-accent) 50%));
  color: #fff;
  box-shadow: 0 2px 14px color-mix(in oklch, var(--color-accent), transparent 55%);
}
.mode-switch button:disabled { opacity: 0.6; cursor: not-allowed; }

.playing {
  flex: 1;
  min-height: 0;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding-top: 8px;
  overflow: hidden;
}
.wheel-mode { padding-top: 16px; }
.host-dock { flex-shrink: 0; position: relative; z-index: 260; display: flex; justify-content: center; min-height: 68px; align-items: center; }
.continue-pill {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 12px 48px;
  border-radius: 999px;
  border: 1.5px solid color-mix(in oklch, var(--color-accent), white 20%);
  background: linear-gradient(135deg, var(--color-primary), color-mix(in oklch, var(--color-primary), var(--color-accent) 55%));
  color: #fff;
  box-shadow:
    0 0 0 5px color-mix(in oklch, var(--color-accent), transparent 88%),
    var(--glow);
  animation: dock-breathe 2.2s ease-in-out infinite;
  transition: transform var(--anim-duration-fast);
}
.continue-pill::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 22%, rgb(255 255 255 / 30%) 50%, transparent 78%);
  transform: translateX(-130%);
  animation: dock-sheen 3.2s ease-in-out infinite;
  pointer-events: none;
}
.continue-pill:hover { transform: scale(1.04); }
.continue-label { position: relative; z-index: 1; font-size: 1.3rem; font-weight: 900; letter-spacing: 0.2em; text-indent: 0.2em; }
.continue-sub { position: relative; z-index: 1; font-size: 0.74rem; opacity: 0.92; letter-spacing: 0.04em; font-weight: 500; }
@keyframes dock-sheen {
  0%, 55% { transform: translateX(-130%); }
  100% { transform: translateX(130%); }
}
.rolling-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 13px 34px;
  border-radius: 999px;
  border: 1px solid var(--lane-border);
  background: color-mix(in oklch, var(--color-surface), transparent 20%);
  backdrop-filter: blur(14px);
  box-shadow: var(--glow);
  font-size: 1.02rem;
  letter-spacing: 0.12em;
}
.live-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 12px var(--color-accent);
  animation: dot-pulse 1s ease-in-out infinite;
}
.dock-enter-active, .dock-leave-active { transition: opacity 180ms ease, transform 180ms ease; }
.dock-enter-from, .dock-leave-to { opacity: 0; transform: translateY(8px); }
.finished { flex: 1; display: grid; place-items: center; }
.intro-out-leave-active { transition: opacity 480ms ease, transform 640ms cubic-bezier(0.7, 0, 0.3, 1), filter 480ms ease; }
.intro-out-leave-to { opacity: 0; transform: scale(1.06); filter: blur(8px); }
@keyframes dot-pulse { 50% { opacity: 0.35; transform: scale(0.8); } }
@keyframes dock-breathe {
  0%, 100% { box-shadow: 0 0 0 5px color-mix(in oklch, var(--color-accent), transparent 88%), var(--glow); }
  50% { box-shadow: 0 0 0 10px color-mix(in oklch, var(--color-accent), transparent 82%), var(--glow); }
}
@media (max-width: 960px) {
  .stage-top { grid-template-columns: 1fr auto; }
  .mode-switch { order: 3; grid-column: 1 / -1; justify-self: center; }
  .brand-sub { display: none; }
}
</style>

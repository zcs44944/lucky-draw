<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import NameOrb from '@/components/stage/NameOrb.vue'
import WinnerReveal from '@/components/stage/WinnerReveal.vue'
import WinnerCloseup from '@/components/stage/WinnerCloseup.vue'
import PrizeSummary from '@/components/stage/PrizeSummary.vue'
import { FLIGHT_MS, type DrawPhase, type PauseKind } from '@/stores/draw'
import type { DrawResult, Participant, Prize, Winner } from '@/types'

const emit = defineEmits<{ 'closeup-change': [active: boolean] }>()

const CLOSEUP_MS = 2900

const props = defineProps<{
  prize: Prize | null
  pool: Participant[]
  result: DrawResult | null
  revealed: number
  phase: DrawPhase
  pauseKind?: PauseKind | null
  prizeIndex: number
  prizeTotal: number
  spotlightId?: string | null
  launchSignal?: { id: string; index: number; seq: number } | null
}>()

const rootRef = ref<HTMLElement | null>(null)
const orbRef = ref<InstanceType<typeof NameOrb> | null>(null)
interface FlyingChip {
  key: string
  winnerId: string
  name: string
  left: number
  top: number
}
const flying = ref<FlyingChip[]>([])
const timers = new Set<number>()

/** 单人放大特写：每位中奖者落位后独立展示，再切入席位或本轮汇总 */
const closeupWinner = ref<Winner | null>(null)
const closeupIndex = ref(0)
let closeupTimer = 0
const previewParams = new URLSearchParams(window.location.search)
const stickyCloseup = previewParams.get('demo') === '1' && previewParams.get('preview') === 'closeup'

function hideCloseup() {
  window.clearTimeout(closeupTimer)
  closeupWinner.value = null
}

function showCloseupFor(winner: Winner, index: number) {
  closeupWinner.value = winner
  closeupIndex.value = index
  window.clearTimeout(closeupTimer)
  if (stickyCloseup) return
  closeupTimer = window.setTimeout(() => {
    // 开启「多人中奖时每出一个都等我按继续」：特写原地停留等待主持人继续，不自动收起
    if (props.phase === 'paused' && props.pauseKind === 'winner') return
    closeupWinner.value = null
  }, CLOSEUP_MS)
}

watch(
  () => props.revealed,
  (next, prev) => {
    if (!props.result || next <= 0 || next === prev) return
    const winner = props.result.winners[next - 1]
    if (winner) showCloseupFor(winner, next - 1)
  },
)

watch(
  () => props.result,
  (value) => {
    if (!value) hideCloseup()
  },
)

watch(
  () => props.result?.prizeId,
  () => hideCloseup(),
)

watch(
  () => Boolean(closeupWinner.value),
  (visible) => emit('closeup-change', visible),
)

watch(
  () => props.phase,
  (phase) => {
    if (phase === 'rolling') hideCloseup()
  },
)

onMounted(() => {
  if (stickyCloseup && props.result && props.revealed > 0) {
    const winner = props.result.winners[props.revealed - 1]
    if (winner) showCloseupFor(winner, props.revealed - 1)
  }
})

/** 圈内排除集合：已落位成卡 + 正在飞行途中的名字，全部同步从圆圈里消失 */
const excludedIds = computed(() => {
  const set = new Set<string>()
  props.result?.winners.slice(0, props.revealed).forEach((w) => set.add(w.id))
  flying.value.forEach((f) => set.add(f.winnerId))
  return [...set]
})

const remainingInOrb = computed(() => Math.max(0, props.pool.length - excludedIds.value.length))
const lockingNext = computed(() => props.phase === 'revealing' && Boolean(props.spotlightId))
const isPrizePause = computed(() => props.phase === 'paused' && props.pauseKind === 'prize' && Boolean(props.result))
const showSummary = computed(() => isPrizePause.value && !closeupWinner.value)
const showReveal = computed(() => Boolean(props.result) && props.revealed > 0 && !showSummary.value)
/** 正在特写中的中奖者暂不入座，等特写退场（按下继续）时再弹出进入右侧名单 */
const hiddenWinnerId = computed(() => closeupWinner.value?.id ?? null)
const closeupWaiting = computed(() => props.phase === 'paused' && props.pauseKind === 'winner' && Boolean(closeupWinner.value))

const caption = computed(() => {
  if (showSummary.value) return '本轮奖项已全部揭晓 · 好运继续'
  if (props.phase === 'rolling') {
    return props.revealed > 0
      ? `圈内 ${remainingInOrb.value} 位候选人冲刺碰撞，争夺下一席幸运`
      : `全场 ${props.pool.length} 位候选人正在能量圈内碰撞抽取`
  }
  return `已揭晓 ${props.revealed} / ${props.result?.winners.length ?? props.prize?.count ?? 0} 位 · 圈内剩余 ${remainingInOrb.value} 人`
})

watch(
  () => props.launchSignal?.seq,
  async () => {
    const sig = props.launchSignal
    const root = rootRef.value
    const orb = orbRef.value
    if (!sig || !root || !orb) return

    const orbBox = root.querySelector('.orb-wrap')?.getBoundingClientRect()
    // launchBody 原子返回实时坐标并立即把该名牌从圈内移除
    const start =
      orb.launchBody(sig.id) ??
      (orbBox ? { x: orbBox.left + orbBox.width / 2, y: orbBox.top + orbBox.height / 2 } : null)
    if (!start) return

    await nextTick()
    const slot = root.querySelector<HTMLElement>(`[data-slot-index="${sig.index}"]`)
    const cardBox = slot?.getBoundingClientRect()
    const end = cardBox
      ? { x: cardBox.left + cardBox.width / 2, y: cardBox.top + cardBox.height / 2 }
      : start

    const winner = props.result?.winners.find((w) => w.id === sig.id)
    const key = `${sig.id}-${sig.seq}`
    const chip: FlyingChip = {
      key,
      winnerId: sig.id,
      name: winner?.name ?? '',
      left: start.x,
      top: start.y,
    }
    flying.value.push(chip)

    await nextTick()
    const el = root.querySelector<HTMLElement>(`[data-fly-key="${key}"]`)
    const dx = end.x - start.x
    const dy = end.y - start.y
    // 向上拱起的弧线轨迹，落到席位中心时让位给大奖卡
    const arcLift = Math.min(180, Math.max(60, Math.abs(dx) * 0.22))
    const anim = el?.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx * 0.45}px), calc(-50% + ${dy * 0.45 - arcLift}px)) scale(1.42)`,
          opacity: 1,
          offset: 0.52,
        },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.1)`, opacity: 0.86 },
      ],
      { duration: FLIGHT_MS, easing: 'cubic-bezier(0.22, 0.85, 0.26, 1)', fill: 'forwards' },
    )

    const cleanup = () => {
      flying.value = flying.value.filter((f) => f.key !== key)
    }
    if (anim) anim.onfinish = cleanup
    const timer = window.setTimeout(() => {
      cleanup()
      timers.delete(timer)
    }, FLIGHT_MS + 80)
    timers.add(timer)
  },
)

onBeforeUnmount(() => {
  window.clearTimeout(closeupTimer)
  timers.forEach((t) => window.clearTimeout(t))
  timers.clear()
  emit('closeup-change', false)
})
</script>

<template>
  <div ref="rootRef" class="orb-stage">
    <div class="prize-banner">
      <span class="step-tag">
        <i class="step-dot"></i>
        第 {{ prizeIndex + 1 }} / {{ prizeTotal }} 项
      </span>
      <div class="prize-text">
        <h2 class="prize-title">{{ prize?.name }}</h2>
        <p v-if="prize?.description" class="prize-desc">{{ prize.description }}</p>
      </div>
      <span class="count-tag">{{ prize?.count ?? 0 }} 名</span>
    </div>

    <div class="stage-grid">
      <div class="orb-panel">
        <div class="orb-holder">
          <div class="orb-aura"></div>
          <NameOrb
            ref="orbRef"
            :participants="pool"
            :excluded-ids="excludedIds"
            :phase="phase"
            :highlight-id="spotlightId ?? null"
          />
        </div>
        <p class="orb-caption">{{ caption }}</p>
      </div>

      <div class="result-panel">
        <Transition name="fade" mode="out-in">
          <PrizeSummary
            v-if="showSummary && result"
            key="summary"
            :prize="prize"
            :result="result"
            :index="prizeIndex"
            :total="prizeTotal"
          />
          <WinnerReveal
            v-else-if="showReveal && result"
            key="reveal"
            :prize="prize"
            :result="result"
            :revealed="revealed"
            :hidden-winner-id="hiddenWinnerId"
            :locking-next="lockingNext"
            :rolling="phase === 'rolling'"
          />
          <div v-else key="preview" class="prize-preview">
            <div class="gift-halo">
              <span class="orbit o1"></span>
              <span class="orbit o2"></span>
              <span class="orbit o3"></span>
              <span class="gift-icon">🎁</span>
            </div>
            <div class="preview-label">{{ phase === 'rolling' ? '正在抽取' : '幸运锁定中' }}</div>
            <h3 class="preview-name">{{ prize?.name }}</h3>
            <p class="preview-desc">{{ prize?.description || `幸运名额 ${prize?.count ?? 0} 位` }}</p>
            <div class="status-pill">
              <i></i>
              {{ phase === 'rolling' ? '幸运能量碰撞中…' : `正在点亮第 ${revealed + 1} 席幸运…` }}
            </div>
          </div>
        </Transition>
      </div>
    </div>

    <Transition name="closeup">
      <WinnerCloseup
        v-if="closeupWinner"
        :winner="closeupWinner"
        :prize-name="prize?.name ?? result?.prizeName ?? ''"
        :index="closeupIndex"
        :total="result?.winners.length ?? 0"
        :waiting="closeupWaiting"
      />
    </Transition>

    <Teleport to="body">
      <div
        v-for="f in flying"
        :key="f.key"
        :data-fly-key="f.key"
        class="fly-chip"
        :style="{ left: `${f.left}px`, top: `${f.top}px` }"
        aria-hidden="true"
      >
        {{ f.name }}
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.orb-stage {
  width: min(1440px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.prize-banner {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  flex-wrap: wrap;
  padding: 10px 26px 10px 18px;
  border-radius: 20px;
  border: 1px solid var(--lane-border);
  background:
    linear-gradient(180deg, color-mix(in oklch, var(--color-accent), transparent 92%), transparent),
    color-mix(in oklch, var(--color-surface), transparent 42%);
  backdrop-filter: blur(14px);
  width: fit-content;
  margin: 0 auto;
  box-shadow: var(--glow), inset 0 1px 0 rgb(255 255 255 / 8%);
}
.step-tag {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-family: var(--font-number);
  font-size: 0.76rem;
  letter-spacing: 0.1em;
  color: var(--color-accent);
  padding: 6px 13px;
  border: 1px solid var(--lane-border);
  border-radius: 999px;
  background: color-mix(in oklch, var(--color-bg), transparent 35%);
  white-space: nowrap;
}
.step-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 10px var(--color-accent);
  animation: dot-blink 1.6s ease-in-out infinite;
}
.prize-text { text-align: center; }
.prize-title {
  font-size: clamp(1.55rem, 3vw, 2.5rem);
  font-weight: 900;
  letter-spacing: 0.12em;
  line-height: 1.12;
  background: linear-gradient(180deg, #ffffff 16%, color-mix(in oklch, var(--color-accent), white 46%) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 18px color-mix(in oklch, var(--color-accent), transparent 72%));
}
[data-theme='minimal'] .prize-title { background: linear-gradient(180deg, #0f172a, #1d4ed8); -webkit-background-clip: text; background-clip: text; filter: none; }
.prize-desc {
  font-size: 0.82rem;
  color: var(--color-text-muted);
  letter-spacing: 0.14em;
  margin-top: 2px;
}
.count-tag {
  font-size: 0.84rem;
  color: var(--color-accent);
  font-weight: 800;
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.stage-grid {
  display: grid;
  grid-template-columns: minmax(320px, 1fr) minmax(390px, 1.05fr);
  align-items: center;
  gap: clamp(22px, 3vw, 40px);
}
.orb-panel { display: flex; flex-direction: column; align-items: center; gap: 12px; min-width: 0; }
.orb-holder { position: relative; width: 100%; display: grid; place-items: center; }
.orb-aura {
  position: absolute;
  inset: 8%;
  border-radius: 50%;
  background: radial-gradient(circle, color-mix(in oklch, var(--color-accent), transparent 74%), transparent 68%);
  filter: blur(26px);
  pointer-events: none;
}
.orb-caption {
  font-size: 0.82rem;
  color: var(--color-text-muted);
  letter-spacing: 0.1em;
  text-align: center;
  padding: 6px 18px;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-surface), transparent 50%);
  backdrop-filter: blur(10px);
}
.result-panel {
  min-height: 440px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px;
}
.prize-preview {
  position: relative;
  overflow: hidden;
  width: 100%;
  max-width: 460px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 36px 28px 32px;
  border-radius: 30px;
  border: 1px solid var(--lane-border);
  background:
    radial-gradient(ellipse at 50% 0%, color-mix(in oklch, var(--color-accent), transparent 72%), transparent 58%),
    color-mix(in oklch, var(--color-surface), transparent 28%);
  backdrop-filter: blur(18px);
  box-shadow: var(--glow), inset 0 1px 0 rgb(255 255 255 / 8%);
}
.gift-halo { position: relative; width: 180px; height: 180px; display: grid; place-items: center; }
.gift-icon {
  position: relative;
  z-index: 2;
  font-size: 5.2rem;
  font-family: 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif;
  filter: drop-shadow(0 0 26px var(--color-accent));
  animation: float-box 3.2s ease-in-out infinite;
}
.orbit { position: absolute; border-radius: 50%; border: 1px solid color-mix(in oklch, var(--color-accent), transparent 42%); }
.orbit.o1 { inset: 0; transform: rotateX(64deg) rotateZ(12deg); animation: spin-flat 6s linear infinite; }
.orbit.o2 { inset: 14px; border-style: dashed; opacity: 0.75; animation: spin-ring 9s linear reverse infinite; }
.orbit.o3 { inset: 28px; border: 0; border-top: 1.5px solid color-mix(in oklch, var(--color-accent), transparent 28%); animation: spin-ring 4.5s linear infinite; }
.preview-label { font-size: 0.76rem; letter-spacing: 0.4em; text-indent: 0.4em; color: var(--color-text-muted); margin-top: 8px; }
.preview-name {
  font-size: clamp(1.9rem, 3.4vw, 2.9rem);
  font-weight: 900;
  letter-spacing: 0.1em;
  margin: 6px 0 4px;
  color: var(--color-accent);
  text-shadow: 0 0 26px color-mix(in oklch, var(--color-accent), transparent 55%);
}
.preview-desc { color: var(--color-text-muted); font-size: 0.96rem; }
.status-pill {
  margin-top: 22px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 20px;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-bg), transparent 26%);
  font-size: 0.84rem;
  letter-spacing: 0.08em;
  color: var(--color-text);
}
.status-pill i { width: 7px; height: 7px; border-radius: 50%; background: var(--color-accent); box-shadow: 0 0 10px var(--color-accent); animation: dot-blink 1.2s ease-in-out infinite; }
.fly-chip {
  position: fixed;
  z-index: 300;
  padding: 10px 26px;
  border-radius: 999px;
  border: 2px solid #ffffff;
  background: linear-gradient(135deg, #fef08a, #f59e0b);
  color: #1e1b4b;
  font-weight: 900;
  font-size: 1.3rem;
  letter-spacing: 0.08em;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 0 40px #fde047, 0 0 80px rgb(250 204 21 / 45%);
}
.fade-enter-active, .fade-leave-active { transition: opacity 220ms ease, transform 260ms ease; }
.fade-enter-from { opacity: 0; transform: translateY(8px); }
.fade-leave-to { opacity: 0; transform: translateY(-6px); }
.closeup-enter-active { transition: opacity 260ms ease; }
.closeup-leave-active { transition: opacity 360ms ease, transform 420ms cubic-bezier(0.4, 0, 0.7, 0.2); }
.closeup-leave-to { opacity: 0; transform: scale(0.94); }

@keyframes float-box { 0%, 100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-10px) rotate(4deg); } }
@keyframes spin-ring { to { transform: rotate(360deg); } }
@keyframes spin-flat { to { transform: rotateX(64deg) rotateZ(372deg); } }
@keyframes dot-blink { 50% { opacity: 0.35; transform: scale(0.82); } }
@media (max-width: 980px) {
  .stage-grid { grid-template-columns: 1fr; gap: 14px; }
  .result-panel { min-height: auto; }
}
@media (prefers-reduced-motion: reduce) {
  .gift-icon, .orbit, .step-dot, .status-pill i { animation: none; }
}
</style>

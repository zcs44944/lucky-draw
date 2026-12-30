<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import NameOrb from '@/components/stage/NameOrb.vue'
import WinnerReveal from '@/components/stage/WinnerReveal.vue'
import { FLIGHT_MS, type DrawPhase } from '@/stores/draw'
import type { DrawResult, Participant, Prize } from '@/types'

const props = defineProps<{
  prize: Prize | null
  pool: Participant[]
  result: DrawResult | null
  revealed: number
  phase: DrawPhase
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

/** 圈内排除集合：已落位成卡 + 正在飞行途中的名字，全部同步从圆圈里消失 */
const excludedIds = computed(() => {
  const set = new Set<string>()
  props.result?.winners.slice(0, props.revealed).forEach((w) => set.add(w.id))
  flying.value.forEach((f) => set.add(f.winnerId))
  return [...set]
})

const remainingInOrb = computed(() => Math.max(0, props.pool.length - excludedIds.value.length))
const lockingNext = computed(() => props.phase === 'revealing' && Boolean(props.spotlightId))

const caption = computed(() => {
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
    // 向上拱起的弧线轨迹，落到席位中心时缩小淡出让位给大奖卡
    const arcLift = Math.min(180, Math.max(60, Math.abs(dx) * 0.22))
    const anim = el?.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx * 0.45}px), calc(-50% + ${dy * 0.45 - arcLift}px)) scale(1.38)`,
          opacity: 1,
          offset: 0.52,
        },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.12)`, opacity: 0.9 },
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
  timers.forEach((t) => window.clearTimeout(t))
  timers.clear()
})
</script>

<template>
  <div ref="rootRef" class="orb-stage">
    <div class="prize-banner">
      <span class="step-tag">第 {{ prizeIndex + 1 }} / {{ prizeTotal }} 项</span>
      <div class="prize-text">
        <h2 class="prize-title">{{ prize?.name }}</h2>
        <p v-if="prize?.description" class="prize-desc">{{ prize.description }}</p>
      </div>
      <span class="count-tag">共 {{ prize?.count ?? 0 }} 名</span>
    </div>

    <div class="stage-grid">
      <div class="orb-panel">
        <NameOrb
          ref="orbRef"
          :participants="pool"
          :excluded-ids="excludedIds"
          :phase="phase"
          :highlight-id="spotlightId ?? null"
        />
        <p class="orb-caption">{{ caption }}</p>
      </div>

      <div class="result-panel">
        <Transition name="fade" mode="out-in">
          <WinnerReveal
            v-if="result && (revealed > 0 || phase !== 'rolling')"
            key="reveal"
            :prize="prize"
            :result="result"
            :revealed="revealed"
            :locking-next="lockingNext"
            :rolling="phase === 'rolling'"
          />
          <div v-else key="preview" class="prize-preview">
            <div class="gift-halo">
              <span class="orbit o1"></span>
              <span class="orbit o2"></span>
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
  gap: 12px;
}
.prize-banner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  flex-wrap: wrap;
  padding: 10px 24px;
  border-radius: 18px;
  border: 1px solid var(--lane-border);
  background: color-mix(in oklch, var(--color-surface), transparent 45%);
  backdrop-filter: blur(12px);
  width: fit-content;
  margin: 0 auto;
  box-shadow: var(--glow);
}
.step-tag {
  font-family: var(--font-number);
  font-size: 0.8rem;
  letter-spacing: 0.14em;
  color: var(--color-accent);
  padding: 5px 12px;
  border: 1px solid var(--lane-border);
  border-radius: 999px;
}
.prize-text { text-align: center; }
.prize-title {
  font-size: clamp(1.6rem, 3.2vw, 2.7rem);
  font-weight: 900;
  letter-spacing: 0.1em;
  line-height: 1.15;
  background: linear-gradient(180deg, #ffffff, color-mix(in oklch, var(--color-accent), white 45%));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
[data-theme='minimal'] .prize-title { background: linear-gradient(180deg, #0f172a, #1d4ed8); -webkit-background-clip: text; background-clip: text; }
.prize-desc { font-size: 0.85rem; color: var(--color-text-muted); }
.count-tag { font-size: 0.9rem; color: var(--color-accent); font-weight: 700; }

.stage-grid {
  display: grid;
  grid-template-columns: minmax(320px, 1fr) minmax(380px, 1.08fr);
  align-items: center;
  gap: 36px;
}
.orb-panel { display: flex; flex-direction: column; align-items: center; gap: 10px; min-width: 0; }
.orb-caption { font-size: 0.84rem; color: var(--color-text-muted); letter-spacing: 0.08em; text-align: center; }
.result-panel {
  min-height: 420px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
}
.prize-preview {
  width: 100%;
  max-width: 460px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 36px 28px;
  border-radius: 28px;
  border: 1px solid var(--lane-border);
  background: color-mix(in oklch, var(--color-surface), transparent 35%);
  backdrop-filter: blur(16px);
  box-shadow: var(--glow);
}
.gift-halo { position: relative; width: 180px; height: 180px; display: grid; place-items: center; }
.gift-icon { font-size: 5.2rem; font-family: 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif; filter: drop-shadow(0 0 26px var(--color-accent)); animation: float-box 3s ease-in-out infinite; }
.orbit { position: absolute; inset: 0; border-radius: 50%; border: 1px solid color-mix(in oklch, var(--color-accent), transparent 45%); }
.orbit.o1 { transform: rotateX(65deg) rotateZ(15deg); animation: spin-ring 6s linear infinite; }
.orbit.o2 { inset: 14px; border-style: dashed; animation: spin-ring 9s linear reverse infinite; }
.preview-label { font-size: 0.8rem; letter-spacing: 0.4em; color: var(--color-text-muted); margin-top: 6px; }
.preview-name { font-size: clamp(2rem, 3.5vw, 3rem); font-weight: 900; color: var(--color-accent); margin: 6px 0; letter-spacing: 0.08em; }
.preview-desc { color: var(--color-text-muted); font-size: 1rem; }
.status-pill {
  margin-top: 24px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 22px;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-bg), transparent 30%);
  font-size: 0.88rem;
  letter-spacing: 0.08em;
  color: var(--color-text);
}
.status-pill i { width: 7px; height: 7px; border-radius: 50%; background: var(--color-accent); box-shadow: 0 0 10px var(--color-accent); }
.fly-chip {
  position: fixed;
  z-index: 300;
  padding: 10px 24px;
  border-radius: 999px;
  border: 2px solid #ffffff;
  background: linear-gradient(135deg, #fde047, #f59e0b);
  color: #1e1b4b;
  font-weight: 900;
  font-size: 1.3rem;
  letter-spacing: 0.08em;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 0 40px #fde047, 0 0 80px rgb(250 204 21 / 45%);
}
.fade-enter-active, .fade-leave-active { transition: opacity 200ms ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
@keyframes float-box { 0%, 100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-10px) rotate(4deg); } }
@keyframes spin-ring { to { transform: rotate(360deg); } }
@media (max-width: 980px) {
  .stage-grid { grid-template-columns: 1fr; gap: 14px; }
  .result-panel { min-height: auto; }
}
</style>

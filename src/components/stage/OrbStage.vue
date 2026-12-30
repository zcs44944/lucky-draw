<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { CSSProperties } from 'vue'
import NameOrb from '@/components/stage/NameOrb.vue'
import WinnerReveal from '@/components/stage/WinnerReveal.vue'
import type { DrawPhase } from '@/stores/draw'
import type { DrawResult, Participant, Prize } from '@/types'

const props = defineProps<{
  prize: Prize | null
  pool: Participant[]
  result: DrawResult | null
  revealed: number
  phase: DrawPhase
  prizeIndex: number
  prizeTotal: number
}>()

const rootRef = ref<HTMLElement | null>(null)
const orbRef = ref<InstanceType<typeof NameOrb> | null>(null)
const flying = ref<Array<{ key: string; name: string; fromX: number; fromY: number; dx: number; dy: number }>>([])
const timers = new Set<number>()

const latestWinner = computed(() => {
  if (!props.result || props.revealed <= 0 || props.phase === 'rolling') return null
  return props.result.winners[props.revealed - 1] ?? null
})
const highlightId = computed(() => latestWinner.value?.id ?? null)

watch(
  () => props.revealed,
  async (nowCount, oldCount) => {
    if (props.phase === 'rolling' || nowCount <= oldCount || !props.result) return
    const added = props.result.winners.slice(oldCount, nowCount)
    await nextTick()
    const root = rootRef.value
    const orb = orbRef.value
    if (!root || !orb) return
    const orbBox = root.querySelector('.orb-wrap')?.getBoundingClientRect()
    for (const w of added) {
      const start = orb.getViewportPosition(w.id) ??
        (orbBox ? { x: orbBox.left + orbBox.width / 2, y: orbBox.top + orbBox.height / 2 } : null)
      const card = Array.from(root.querySelectorAll<HTMLElement>('[data-winner-id]')).find(
        (el) => el.dataset.winnerId === w.id,
      )
      if (!start || !card) continue
      const box = card.getBoundingClientRect()
      const key = `${w.id}-${Date.now()}-${oldCount}`
      flying.value.push({
        key,
        name: w.name,
        fromX: start.x,
        fromY: start.y,
        dx: box.left + box.width / 2 - start.x,
        dy: box.top + box.height / 2 - start.y,
      })
      const timer = window.setTimeout(() => {
        flying.value = flying.value.filter((f) => f.key !== key)
        timers.delete(timer)
      }, 720)
      timers.add(timer)
    }
  },
)

onBeforeUnmount(() => {
  timers.forEach((t) => window.clearTimeout(t))
  timers.clear()
})

function flyStyle(f: { fromX: number; fromY: number; dx: number; dy: number }): CSSProperties {
  return {
    left: `${f.fromX}px`,
    top: `${f.fromY}px`,
    '--dx': `${f.dx}px`,
    '--dy': `${f.dy}px`,
  } as CSSProperties
}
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
        <NameOrb ref="orbRef" :participants="pool" :phase="phase" :highlight-id="highlightId" />
        <p class="orb-caption">
          {{ phase === 'rolling' ? `全场 ${pool.length} 位候选人正在能量圈内碰撞抽取` : `已抽中 ${revealed} 人 · 圈内高亮即刚抽中的名字` }}
        </p>
      </div>

      <div class="result-panel">
        <Transition name="fade" mode="out-in">
          <WinnerReveal
            v-if="phase !== 'rolling' && result"
            key="reveal"
            :prize="prize"
            :result="result"
            :revealed="revealed"
          />
          <div v-else key="preview" class="prize-preview">
            <div class="gift-halo">
              <span class="orbit o1"></span>
              <span class="orbit o2"></span>
              <span class="gift-icon">🎁</span>
            </div>
            <div class="preview-label">正在抽取</div>
            <h3 class="preview-name">{{ prize?.name }}</h3>
            <p class="preview-desc">{{ prize?.description || `幸运名额 ${prize?.count ?? 0} 位` }}</p>
            <div class="status-pill"><i></i> 幸运能量碰撞中，即将定格…</div>
          </div>
        </Transition>
      </div>
    </div>

    <Teleport to="body">
      <div
        v-for="f in flying"
        :key="f.key"
        class="fly-chip"
        :style="flyStyle(f)"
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
  padding: 10px 22px;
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
.orb-caption { font-size: 0.82rem; color: var(--color-text-muted); letter-spacing: 0.08em; text-align: center; }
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
.gift-icon { font-size: 5.2rem; filter: drop-shadow(0 0 26px var(--color-accent)); animation: float-box 3s ease-in-out infinite; }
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
  transform: translate(-50%, -50%) scale(1);
  padding: 8px 18px;
  border-radius: 999px;
  border: 2px solid #ffffff;
  background: var(--color-accent);
  color: var(--color-bg);
  font-weight: 900;
  font-size: 1.15rem;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 0 32px var(--color-accent);
  animation: fly-to-slot 660ms cubic-bezier(0.18, 0.85, 0.24, 1) forwards;
}
.fade-enter-active, .fade-leave-active { transition: opacity 240ms ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
@keyframes fly-to-slot {
  0% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
  70% { opacity: 1; }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.7); }
}
@keyframes float-box { 0%, 100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-10px) rotate(4deg); } }
@keyframes spin-ring { to { transform: rotate(360deg); } }
@media (max-width: 980px) {
  .stage-grid { grid-template-columns: 1fr; gap: 14px; }
  .result-panel { min-height: auto; }
}
</style>

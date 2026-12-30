<script setup lang="ts">
import { computed } from 'vue'
import type { DrawResult, Prize } from '@/types'

const props = defineProps<{
  prize: Prize | null
  result: DrawResult | null
  revealed: number
  lockingNext?: boolean
  rolling?: boolean
}>()
const compact = computed(() => (props.result?.winners.length ?? 0) > 6)
</script>

<template>
  <div v-if="result" class="reveal" :class="{ compact }">
    <div class="reveal-head">
      <span class="live-dot"></span>
      <span class="label">{{ rolling ? `「${prize?.name ?? result.prizeName}」正在碰撞抽取下一席…` : `${prize?.name ?? result.prizeName} · 中奖席位` }}</span>
      <span class="count">{{ revealed }} / {{ result.winners.length }}</span>
    </div>

    <div class="winner-grid">
      <div
        v-for="(w, i) in result.winners"
        :key="i"
        class="slot"
        :class="{ filled: i < revealed, targeting: (lockingNext || rolling) && i === revealed }"
        :data-slot-index="i"
      >
        <div v-if="i < revealed" class="winner-card" :data-winner-id="w.id">
          <span class="shine"></span>
          <span class="land-ring"></span>
          <span class="winner-no">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="winner-name">{{ w.name }}</span>
          <span v-if="w.department" class="winner-dept">{{ w.department }}</span>
        </div>
        <div v-else class="slot-empty">
          <span>{{ String(i + 1).padStart(2, '0') }}</span>
          <small>{{ i === revealed && (lockingNext || rolling) ? (rolling ? '碰撞抽取中' : '即将揭晓') : '虚位以待' }}</small>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.reveal { width: 100%; }
.reveal-head {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 16px;
  font-size: 0.88rem;
  letter-spacing: 0.1em;
  color: var(--color-text-muted);
}
.count { font-family: var(--font-number); color: var(--color-accent); font-weight: 800; }
.live-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 12px var(--color-accent);
  animation: pulse-dot 1.4s ease-in-out infinite;
}
.winner-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  justify-items: stretch;
}
.compact .winner-grid { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.slot { min-height: 128px; display: grid; }
.compact .slot { min-height: 92px; }
.slot-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 18px;
  border: 1px dashed color-mix(in oklch, var(--color-accent), transparent 72%);
  background: color-mix(in oklch, var(--color-surface), transparent 86%);
  color: var(--color-text-muted);
  font-family: var(--font-number);
  font-size: 1.25rem;
  opacity: 0.62;
  transition: border-color 200ms ease, opacity 200ms ease, box-shadow 200ms ease;
}
.slot.targeting .slot-empty {
  border-style: solid;
  border-color: #fde047;
  color: var(--color-text);
  opacity: 1;
  box-shadow: 0 0 28px color-mix(in oklch, var(--color-accent), transparent 55%);
  animation: slot-breathe 0.9s ease-in-out infinite;
}
.slot-empty small { font-family: var(--font-display); font-size: 0.72rem; letter-spacing: 0.16em; }
.winner-card {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px 24px;
  border-radius: 18px;
  border: 1.5px solid color-mix(in oklch, var(--color-accent), transparent 12%);
  background:
    radial-gradient(circle at 50% 0%, color-mix(in oklch, var(--color-accent), transparent 68%), transparent 72%),
    color-mix(in oklch, var(--color-surface), transparent 8%);
  box-shadow: var(--glow), 0 0 36px color-mix(in oklch, var(--color-accent), transparent 62%);
  backdrop-filter: blur(14px);
  text-align: center;
  animation: card-pop 560ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.winner-no {
  font-family: var(--font-number);
  font-size: 0.72rem;
  letter-spacing: 0.24em;
  color: var(--color-accent);
}
.winner-name {
  font-size: clamp(2rem, 3.4vw, 3.1rem);
  font-weight: 900;
  letter-spacing: 0.08em;
  margin: 6px 0 4px;
  background: linear-gradient(180deg, var(--color-text), color-mix(in oklch, var(--color-accent), var(--color-text) 55%));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.compact .winner-card { padding: 12px 14px; border-radius: 14px; }
.compact .winner-name { font-size: clamp(1.35rem, 2vw, 1.8rem); margin: 2px 0; }
.winner-dept { font-size: 0.84rem; color: var(--color-text-muted); letter-spacing: 0.06em; }
.shine {
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 20%, color-mix(in oklch, var(--color-accent), transparent 78%) 50%, transparent 80%);
  transform: translateX(-120%);
  animation: card-shine 2.6s ease-in-out 0.7s infinite;
  pointer-events: none;
}
.land-ring {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  border: 3px solid #fde047;
  pointer-events: none;
  animation: land-flash 700ms ease-out forwards;
}
@keyframes card-pop {
  0% { opacity: 0.4; transform: scale(0.72) translateY(14px); filter: brightness(1.9); }
  55% { opacity: 1; transform: scale(1.07) translateY(-2px); filter: brightness(1.2); }
  100% { opacity: 1; transform: scale(1) translateY(0); filter: brightness(1); }
}
@keyframes land-flash {
  0% { opacity: 1; transform: scale(1); }
  100% { opacity: 0; transform: scale(1.18); }
}
@keyframes card-shine { 0%, 60% { transform: translateX(-120%); } 100% { transform: translateX(120%); } }
@keyframes pulse-dot { 50% { opacity: 0.4; transform: scale(0.8); } }
@keyframes slot-breathe { 50% { transform: scale(1.03); } }
@media (prefers-reduced-motion: reduce) {
  .winner-card, .shine, .slot.targeting .slot-empty { animation: none; }
}
</style>

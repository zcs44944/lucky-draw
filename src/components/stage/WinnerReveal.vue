<script setup lang="ts">
import { computed } from 'vue'
import type { DrawResult, Prize } from '@/types'

const props = defineProps<{
  prize: Prize | null
  result: DrawResult | null
  revealed: number
  /** 正在全屏特写中的中奖者：暂不在右侧席位显示，特写退场时再弹出进入名单 */
  hiddenWinnerId?: string | null
  lockingNext?: boolean
  rolling?: boolean
}>()
const compact = computed(() => (props.result?.winners.length ?? 0) > 6)
const latestIndex = computed(() => (props.rolling ? -1 : props.revealed - 1))
</script>

<template>
  <div v-if="result" class="reveal" :class="{ compact }">
    <div class="reveal-head">
      <span class="live-dot"></span>
      <span class="label">
        {{ rolling ? `「${prize?.name ?? result.prizeName}」正在碰撞抽取下一席…` : `${prize?.name ?? result.prizeName} · 中奖席位` }}
      </span>
      <span class="count">{{ revealed }} / {{ result.winners.length }}</span>
    </div>

    <div class="winner-grid">
      <div
        v-for="(w, i) in result.winners"
        :key="i"
        class="slot"
        :class="{
          filled: i < revealed,
          targeting: (lockingNext || rolling) && i === revealed,
          latest: i === latestIndex,
        }"
        :data-slot-index="i"
      >
        <div v-if="i < revealed && w.id !== hiddenWinnerId" class="winner-card" :data-winner-id="w.id">
          <span class="shine"></span>
          <span class="land-ring"></span>
          <span class="winner-no">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="winner-name">{{ w.name }}</span>
          <span v-if="w.department || w.employeeId" class="winner-meta">
            <span v-if="w.department" class="winner-dept">{{ w.department }}</span>
            <span v-if="w.department && w.employeeId" class="meta-sep"> · </span>
            <span v-if="w.employeeId" class="winner-id">工号 {{ w.employeeId }}</span>
          </span>
        </div>
        <div v-else class="slot-empty">
          <span class="slot-no">{{ String(i + 1).padStart(2, '0') }}</span>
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
  font-size: 0.86rem;
  letter-spacing: 0.1em;
  color: var(--color-text-muted);
}
.count { font-family: var(--font-number); color: var(--color-accent); font-weight: 800; }
.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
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
.slot { min-height: 132px; display: grid; }
.compact .slot { min-height: 96px; }
.slot-empty {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 20px;
  border: 1px dashed color-mix(in oklch, var(--color-accent), transparent 68%);
  background:
    radial-gradient(circle at 50% 0%, color-mix(in oklch, var(--color-accent), transparent 92%), transparent 70%),
    color-mix(in oklch, var(--color-surface), transparent 84%);
  color: var(--color-text-muted);
  font-family: var(--font-number);
  opacity: 0.7;
  transition: border-color 220ms ease, opacity 220ms ease, box-shadow 220ms ease;
}
.slot-no { font-size: 1.3rem; letter-spacing: 0.12em; }
.slot-empty small { font-family: var(--font-display); font-size: 0.7rem; letter-spacing: 0.18em; }
.slot.targeting .slot-empty {
  border-style: solid;
  border-color: #fde047;
  color: var(--color-text);
  opacity: 1;
  box-shadow: 0 0 30px color-mix(in oklch, var(--color-accent), transparent 52%), inset 0 0 24px color-mix(in oklch, #fde047, transparent 82%);
  animation: slot-breathe 0.95s ease-in-out infinite;
}
.slot.targeting .slot-empty::after {
  content: '';
  position: absolute;
  inset: -40%;
  background: conic-gradient(from 0deg, transparent 0 62%, color-mix(in oklch, #fde047, transparent 68%) 70%, transparent 78% 100%);
  animation: spin 2.4s linear infinite;
  pointer-events: none;
}
.winner-card {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 18px 22px 16px;
  border-radius: 20px;
  border: 1.5px solid color-mix(in oklch, var(--color-accent), transparent 14%);
  background:
    radial-gradient(circle at 50% 0%, color-mix(in oklch, var(--color-accent), transparent 64%), transparent 72%),
    linear-gradient(180deg, color-mix(in oklch, var(--color-surface), transparent 6%), color-mix(in oklch, var(--color-surface-2), transparent 18%));
  box-shadow: var(--glow), 0 0 38px color-mix(in oklch, var(--color-accent), transparent 62%), inset 0 1px 0 rgb(255 255 255 / 12%);
  backdrop-filter: blur(14px);
  text-align: center;
  animation: card-pop 560ms cubic-bezier(0.16, 1, 0.3, 1) both;
  transition: box-shadow 320ms ease, border-color 320ms ease;
}
.slot.latest .winner-card {
  border-color: color-mix(in oklch, #fde047, var(--color-accent) 35%);
  box-shadow: var(--glow), 0 0 0 2px color-mix(in oklch, #fde047, transparent 62%), 0 0 46px color-mix(in oklch, #fde047, transparent 58%);
}
.winner-no {
  font-family: var(--font-number);
  font-size: 0.7rem;
  letter-spacing: 0.26em;
  text-indent: 0.26em;
  color: var(--color-accent);
}
.winner-name {
  font-size: clamp(1.9rem, 3.2vw, 2.95rem);
  font-weight: 900;
  letter-spacing: 0.1em;
  line-height: 1.15;
  margin: 6px 0 4px;
  background: linear-gradient(180deg, #ffffff 8%, color-mix(in oklch, var(--color-accent), #ffffff 45%) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 18px color-mix(in oklch, var(--color-accent), transparent 68%));
}
[data-theme='minimal'] .winner-name {
  background: linear-gradient(180deg, #0f172a 10%, #1d4ed8 100%);
  -webkit-background-clip: text;
  background-clip: text;
  filter: none;
}
.compact .winner-card { padding: 12px 14px 10px; border-radius: 15px; }
.compact .winner-name { font-size: clamp(1.28rem, 1.9vw, 1.72rem); margin: 2px 0; }
.winner-meta {
  font-size: 0.8rem;
  color: var(--color-text-muted);
  letter-spacing: 0.05em;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.compact .winner-meta { font-size: 0.68rem; }
.winner-id {
  font-family: var(--font-code);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}
.shine {
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 22%, color-mix(in oklch, var(--color-accent), transparent 76%) 50%, transparent 78%);
  transform: translateX(-120%);
  animation: card-shine 2.8s ease-in-out 0.7s infinite;
  pointer-events: none;
}
.land-ring {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  border: 3px solid #fde047;
  pointer-events: none;
  animation: land-flash 720ms ease-out forwards;
}
@keyframes card-pop {
  0% { opacity: 0.3; transform: scale(0.68) translateY(16px); filter: brightness(2); }
  55% { opacity: 1; transform: scale(1.07) translateY(-3px); filter: brightness(1.22); }
  100% { opacity: 1; transform: scale(1) translateY(0); filter: brightness(1); }
}
@keyframes land-flash {
  0% { opacity: 1; transform: scale(1); }
  100% { opacity: 0; transform: scale(1.2); }
}
@keyframes card-shine { 0%, 58% { transform: translateX(-120%); } 100% { transform: translateX(120%); } }
@keyframes pulse-dot { 50% { opacity: 0.4; transform: scale(0.8); } }
@keyframes slot-breathe { 50% { transform: scale(1.03); } }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .winner-card, .shine, .slot.targeting .slot-empty, .slot.targeting .slot-empty::after { animation: none; }
}
</style>

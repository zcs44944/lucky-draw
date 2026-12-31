<script setup lang="ts">
import ConfettiBurst from '@/components/stage/ConfettiBurst.vue'
import type { Winner } from '@/types'

defineProps<{
  winner: Winner
  prizeName: string
  index: number
  total: number
  /** 等待主持人按「继续抽奖」时停留在此特写界面 */
  waiting?: boolean
}>()
</script>

<template>
  <div class="closeup" role="status" aria-live="polite">
    <div class="closeup-veil"></div>
    <div class="closeup-rays"></div>
    <div class="closeup-ring r1"></div>
    <div class="closeup-ring r2"></div>
    <ConfettiBurst :count="30" wide />

    <div class="closeup-card">
      <div class="closeup-top">
        <span class="closeup-eyebrow">LUCKY WINNER · 幸运中奖者</span>
        <span class="closeup-seq">第 {{ index + 1 }} / {{ total }} 位</span>
      </div>

      <div class="closeup-prize">
        <span class="prize-dot"></span>
        {{ prizeName }}
        <span class="prize-dot"></span>
      </div>

      <h2 class="closeup-name">{{ winner.name }}</h2>

      <div class="closeup-meta">
        <div v-if="winner.department" class="meta-item">
          <span class="meta-label">部门</span>
          <strong class="meta-value">{{ winner.department }}</strong>
        </div>
        <div v-if="winner.employeeId" class="meta-item">
          <span class="meta-label">工号</span>
          <strong class="meta-value mono">{{ winner.employeeId }}</strong>
        </div>
        <div v-if="!winner.department && !winner.employeeId" class="meta-item">
          <span class="meta-label">奖项</span>
          <strong class="meta-value">{{ prizeName }}</strong>
        </div>
      </div>

      <p class="closeup-foot">
        <span class="foot-star">✦</span>
        恭喜中奖 · 有请上台领奖
        <span class="foot-star">✦</span>
      </p>

      <div v-if="waiting" class="closeup-wait">
        <i></i>
        特写停留中 · 按「继续抽奖」后入座并抽取下一位
      </div>
    </div>
  </div>
</template>

<style scoped>
.closeup {
  position: fixed;
  inset: 0;
  z-index: 150;
  display: grid;
  place-items: center;
  padding: 20px;
  pointer-events: none;
  overflow: hidden;
}
.closeup-veil {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse at 50% 48%, color-mix(in oklch, var(--color-bg), transparent 12%) 0%, color-mix(in oklch, var(--color-bg), transparent 32%) 48%, color-mix(in oklch, var(--color-bg), transparent 52%) 100%);
  backdrop-filter: blur(4px) saturate(1.05);
  animation: veil-in 360ms ease both;
}
.closeup-rays {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 160vmax;
  height: 160vmax;
  transform: translate(-50%, -50%);
  background: conic-gradient(
    from 0deg,
    transparent 0 6%,
    color-mix(in oklch, var(--color-accent), transparent 82%) 6.5% 8%,
    transparent 8.5% 16%,
    color-mix(in oklch, var(--color-accent), transparent 86%) 16.5% 18%,
    transparent 18.5% 27%,
    color-mix(in oklch, var(--color-accent), transparent 82%) 27.5% 29%,
    transparent 29.5% 100%
  );
  animation: rays-spin 36s linear infinite;
  opacity: 0.85;
  mask-image: radial-gradient(circle at center, #000 0%, rgb(0 0 0 / 55%) 34%, transparent 68%);
}
.closeup-ring {
  position: absolute;
  left: 50%;
  top: 50%;
  border-radius: 50%;
  border: 1.5px solid color-mix(in oklch, var(--color-accent), transparent 45%);
  pointer-events: none;
}
.closeup-ring.r1 {
  width: min(76vh, 720px);
  height: min(76vh, 720px);
  margin: calc(min(76vh, 720px) / -2) 0 0 calc(min(76vh, 720px) / -2);
  animation: ring-ripple 1.5s ease-out both;
}
.closeup-ring.r2 {
  width: min(96vh, 920px);
  height: min(96vh, 920px);
  margin: calc(min(96vh, 920px) / -2) 0 0 calc(min(96vh, 920px) / -2);
  border-style: dashed;
  opacity: 0.55;
  animation: ring-ripple 1.7s 0.16s ease-out both;
}
.closeup-card {
  position: relative;
  z-index: 4;
  width: min(920px, 92vw);
  padding: clamp(30px, 5vh, 54px) clamp(26px, 5vw, 74px) clamp(26px, 4vh, 42px);
  border-radius: clamp(24px, 4vw, 40px);
  border: 1.5px solid color-mix(in oklch, var(--color-accent), transparent 22%);
  background:
    radial-gradient(ellipse at 50% 0%, color-mix(in oklch, var(--color-accent), transparent 64%), transparent 62%),
    linear-gradient(180deg, color-mix(in oklch, var(--color-surface), transparent 10%), color-mix(in oklch, var(--color-bg), transparent 8%));
  box-shadow:
    0 0 0 1px color-mix(in oklch, var(--color-accent), transparent 70%),
    0 0 80px color-mix(in oklch, var(--color-accent), transparent 58%),
    0 30px 80px rgb(0 0 0 / 40%);
  backdrop-filter: blur(20px);
  text-align: center;
  animation: closeup-in 640ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.closeup-card::before,
.closeup-card::after {
  content: '';
  position: absolute;
  width: 54px;
  height: 54px;
  border: 2px solid color-mix(in oklch, var(--color-accent), transparent 25%);
  pointer-events: none;
}
.closeup-card::before {
  left: 18px;
  top: 18px;
  border-right: 0;
  border-bottom: 0;
  border-radius: 14px 0 0 0;
}
.closeup-card::after {
  right: 18px;
  bottom: 18px;
  border-left: 0;
  border-top: 0;
  border-radius: 0 0 14px 0;
}
.closeup-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}
.closeup-eyebrow {
  font-family: var(--font-number);
  font-size: clamp(0.66rem, 1.05vw, 0.78rem);
  letter-spacing: 0.3em;
  color: var(--color-accent);
}
.closeup-seq {
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 58%);
  background: color-mix(in oklch, var(--color-accent), transparent 88%);
  color: var(--color-text);
  font-family: var(--font-number);
  font-size: 0.76rem;
  letter-spacing: 0.08em;
}
.closeup-prize {
  margin-top: clamp(14px, 2.6vh, 26px);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  font-size: clamp(0.92rem, 1.5vw, 1.16rem);
  font-weight: 800;
  letter-spacing: 0.22em;
  color: color-mix(in oklch, var(--color-accent), var(--color-text) 30%);
  animation: rise-in 620ms 140ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.prize-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 10px var(--color-accent);
}
.closeup-name {
  margin: clamp(8px, 1.6vh, 16px) 0;
  font-size: clamp(3.2rem, 9vw, 7rem);
  font-weight: 900;
  line-height: 1.08;
  letter-spacing: 0.14em;
  text-indent: 0.14em;
  word-break: break-word;
  background: linear-gradient(180deg, #ffffff 4%, color-mix(in oklch, var(--color-accent), #ffffff 42%) 62%, var(--color-accent) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 28px color-mix(in oklch, var(--color-accent), transparent 55%));
  animation: name-in 780ms 180ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
[data-theme='minimal'] .closeup-name {
  background: linear-gradient(180deg, #0f172a 10%, #1d4ed8 100%);
  -webkit-background-clip: text;
  background-clip: text;
  filter: drop-shadow(0 14px 28px rgb(37 99 235 / 18%));
}
.closeup-meta {
  display: flex;
  align-items: stretch;
  justify-content: center;
  gap: clamp(10px, 1.6vw, 18px);
  flex-wrap: wrap;
  margin-top: clamp(6px, 1.2vh, 12px);
}
.meta-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: clamp(140px, 20vw, 220px);
  padding: clamp(10px, 1.6vh, 16px) clamp(18px, 2.6vw, 32px);
  border-radius: 18px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 55%);
  background: color-mix(in oklch, var(--color-surface-2), transparent 35%);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 8%), 0 10px 26px rgb(0 0 0 / 16%);
  animation: meta-in 640ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.meta-item:nth-child(1) { animation-delay: 330ms; }
.meta-item:nth-child(2) { animation-delay: 430ms; }
.meta-item:nth-child(3) { animation-delay: 530ms; }
.meta-label {
  font-size: 0.68rem;
  letter-spacing: 0.3em;
  text-indent: 0.3em;
  color: var(--color-text-muted);
}
.meta-value {
  font-size: clamp(1.2rem, 2.2vw, 1.9rem);
  font-weight: 800;
  letter-spacing: 0.06em;
  line-height: 1.2;
  color: var(--color-text);
  max-width: 100%;
  overflow-wrap: anywhere;
}
.meta-value.mono {
  font-family: var(--font-code);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.06em;
  font-weight: 800;
}
.closeup-foot {
  margin-top: clamp(16px, 2.8vh, 28px);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  font-size: clamp(0.82rem, 1.4vw, 1rem);
  letter-spacing: 0.26em;
  text-indent: 0.26em;
  color: var(--color-text-muted);
  animation: rise-in 640ms 520ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.foot-star { color: var(--color-accent); font-size: 0.8em; }
.closeup-wait {
  margin: 14px auto 0;
  display: flex;
  width: fit-content;
  align-items: center;
  gap: 8px;
  padding: 7px 18px;
  border-radius: 999px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 52%);
  background: color-mix(in oklch, var(--color-accent), transparent 88%);
  color: var(--color-accent);
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  animation: wait-breathe 1.8s ease-in-out infinite;
}
.closeup-wait i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 10px var(--color-accent);
}
@keyframes wait-breathe {
  0%, 100% { opacity: 0.72; transform: scale(0.99); }
  50% { opacity: 1; transform: scale(1.02); }
}

@keyframes veil-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes rays-spin { to { transform: translate(-50%, -50%) rotate(360deg); } }
@keyframes ring-ripple {
  0% { transform: scale(0.55); opacity: 0; }
  35% { opacity: 0.85; }
  100% { transform: scale(1.08); opacity: 0; }
}
@keyframes closeup-in {
  0% { opacity: 0; transform: scale(0.82) translateY(16px); filter: blur(8px); }
  60% { opacity: 1; transform: scale(1.025) translateY(0); filter: blur(0); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes name-in {
  0% { opacity: 0; transform: translateY(18px) scale(0.92); letter-spacing: 0.34em; filter: blur(8px); }
  100% { opacity: 1; transform: translateY(0) scale(1); letter-spacing: 0.14em; filter: blur(0); }
}
@keyframes meta-in {
  from { opacity: 0; transform: translateY(18px) scale(0.94); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes rise-in {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .closeup-rays, .closeup-ring { animation: none; }
  .closeup-card, .closeup-name, .closeup-meta .meta-item, .closeup-prize, .closeup-foot { animation: none; }
}
</style>

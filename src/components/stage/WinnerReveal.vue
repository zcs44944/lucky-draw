<script setup lang="ts">
import type { DrawResult, Prize } from '@/types'

defineProps<{ prize: Prize | null; result: DrawResult | null; revealed: number }>()
</script>

<template>
  <div v-if="result" class="reveal">
    <div class="reveal-head">
      <span class="prize-name">{{ prize?.name ?? result.prizeName }}</span>
      <span class="muted">{{ revealed }} / {{ result.winners.length }}</span>
    </div>
    <div class="winner-grid">
      <div v-for="(w, i) in result.winners.slice(0, revealed)" :key="w.id" class="winner-card">
        <span class="winner-no">{{ String(i + 1).padStart(2, '0') }}</span>
        <span class="winner-name">{{ w.name }}</span>
        <span v-if="w.department" class="winner-dept">{{ w.department }}</span>
        <span v-if="w.isFixed" class="fixed-tag">内定</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.reveal { width: 100%; margin-top: 16px; }
.reveal-head {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 14px;
  margin-bottom: 14px;
}
.prize-name {
  font-size: clamp(1.3rem, 2.6vw, 2.1rem);
  font-weight: 800;
  color: var(--color-accent);
  letter-spacing: 0.08em;
}
.winner-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; }
.winner-card {
  position: relative;
  min-width: 180px;
  padding: 18px 26px;
  border-radius: 16px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 35%);
  background: color-mix(in oklch, var(--color-surface), transparent 20%);
  box-shadow: var(--glow);
  text-align: center;
  animation: pop-in var(--anim-duration-slow) cubic-bezier(0.16, 1, 0.3, 1) both;
}
.winner-no {
  display: block;
  font-family: var(--font-number);
  font-size: 0.72rem;
  letter-spacing: 0.2em;
  color: var(--color-accent);
}
.winner-name {
  display: block;
  font-size: clamp(1.8rem, 3vw, 2.6rem);
  font-weight: 900;
  letter-spacing: 0.06em;
  margin: 2px 0;
}
.winner-dept { font-size: 0.8rem; color: var(--color-text-muted); }
.fixed-tag {
  position: absolute;
  top: 8px;
  right: 10px;
  font-size: 0.62rem;
  padding: 1px 6px;
  border-radius: 999px;
  border: 1px solid var(--color-accent);
  color: var(--color-accent);
}
@keyframes pop-in {
  from { opacity: 0; transform: scale(0.82) translateY(18px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
</style>

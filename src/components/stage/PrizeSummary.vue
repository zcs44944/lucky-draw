<script setup lang="ts">
import { computed } from 'vue'
import ConfettiBurst from '@/components/stage/ConfettiBurst.vue'
import { exportRoundCsv, exportRoundXlsx } from '@/utils/io'
import { useToast } from '@/composables/useToast'
import type { DrawResult, Prize } from '@/types'

const props = defineProps<{
  prize: Prize | null
  result: DrawResult
  index: number
  total: number
}>()

const toast = useToast()
const dense = computed(() => props.result.winners.length > 6)
const prizeDescription = computed(() => props.prize?.description ?? '')

function downloadXlsx() {
  exportRoundXlsx(props.result, prizeDescription.value)
  toast.push(`「${props.result.prizeName}」本轮中奖名单 Excel 已导出`)
}

function downloadCsv() {
  exportRoundCsv(props.result, prizeDescription.value)
  toast.push(`「${props.result.prizeName}」本轮中奖名单 CSV 已导出`)
}
</script>

<template>
  <div class="prize-summary">
    <div class="summary-glow"></div>
    <ConfettiBurst :count="22" />
    <div class="summary-head">
      <span class="summary-eyebrow">ROUND COMPLETE · 第 {{ index + 1 }} / {{ total }} 项</span>
      <div class="summary-title-row">
        <h3 class="summary-title">{{ prize?.name ?? result.prizeName }}</h3>
        <span class="summary-badge">{{ result.winners.length }} 位中奖者</span>
      </div>
      <p v-if="prizeDescription" class="summary-desc">{{ prizeDescription }}</p>
    </div>

    <ul class="summary-list" :class="{ dense }">
      <li
        v-for="(w, i) in result.winners"
        :key="w.id"
        class="summary-row"
        :style="{ '--i': i }"
      >
        <span class="summary-no">{{ String(i + 1).padStart(2, '0') }}</span>
        <div class="summary-person">
          <strong class="summary-name">{{ w.name }}</strong>
          <span class="summary-meta">
            <span v-if="w.department">{{ w.department }}</span>
            <span v-if="w.department && w.employeeId"> · </span>
            <span v-if="w.employeeId" class="summary-id">工号 {{ w.employeeId }}</span>
            <span v-if="!w.department && !w.employeeId">—</span>
          </span>
        </div>
        <span v-if="w.isFixed" class="summary-fixed">内定</span>
        <span class="summary-check">✓</span>
      </li>
    </ul>

    <div class="summary-foot">
      <span class="summary-note">全部奖项结束后展示完整中奖总榜，可整场导出</span>
      <div class="summary-actions">
        <button class="summary-export primary" @click="downloadXlsx">导出本轮 Excel</button>
        <button class="summary-export" @click="downloadCsv">CSV</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.prize-summary {
  position: relative;
  overflow: hidden;
  width: 100%;
  max-width: 560px;
  padding: 26px 26px 22px;
  border-radius: 28px;
  border: 1.5px solid color-mix(in oklch, var(--color-accent), transparent 24%);
  background:
    radial-gradient(ellipse at 50% 0%, color-mix(in oklch, var(--color-accent), transparent 66%), transparent 62%),
    color-mix(in oklch, var(--color-surface), transparent 12%);
  box-shadow:
    0 0 0 5px color-mix(in oklch, var(--color-accent), transparent 92%),
    var(--glow),
    0 24px 60px rgb(0 0 0 / 26%);
  backdrop-filter: blur(18px);
  animation: summary-in 620ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.summary-glow {
  position: absolute;
  top: -80px;
  left: 50%;
  width: 320px;
  height: 200px;
  transform: translateX(-50%);
  background: radial-gradient(circle, color-mix(in oklch, var(--color-accent), transparent 48%), transparent 70%);
  pointer-events: none;
}
.summary-head {
  position: relative;
  z-index: 2;
  text-align: center;
  margin-bottom: 16px;
}
.summary-eyebrow {
  font-family: var(--font-number);
  font-size: 0.68rem;
  letter-spacing: 0.26em;
  color: var(--color-accent);
}
.summary-title-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 8px;
}
.summary-title {
  font-size: clamp(1.7rem, 3vw, 2.4rem);
  font-weight: 900;
  letter-spacing: 0.08em;
  line-height: 1.15;
  background: linear-gradient(180deg, #ffffff 12%, color-mix(in oklch, var(--color-accent), #ffffff 40%) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
[data-theme='minimal'] .summary-title {
  background: linear-gradient(180deg, #0f172a 10%, #1d4ed8 100%);
  -webkit-background-clip: text;
  background-clip: text;
}
.summary-badge {
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 55%);
  background: color-mix(in oklch, var(--color-accent), transparent 86%);
  color: var(--color-text);
  font-size: 0.78rem;
  font-weight: 700;
  white-space: nowrap;
}
.summary-desc {
  font-size: 0.84rem;
  color: var(--color-text-muted);
  margin-top: 4px;
  letter-spacing: 0.06em;
}
.summary-list {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: 1fr;
  gap: 9px;
  max-height: min(46vh, 420px);
  overflow-y: auto;
  padding-right: 8px;
  scrollbar-gutter: stable;
}
.summary-list.dense { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.summary-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 14px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 68%);
  background: color-mix(in oklch, var(--color-bg), transparent 22%);
  animation: row-in 520ms cubic-bezier(0.16, 1, 0.3, 1) both;
  animation-delay: calc(var(--i) * 70ms + 140ms);
}
.summary-no {
  flex-shrink: 0;
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: color-mix(in oklch, var(--color-accent), transparent 82%);
  color: var(--color-accent);
  font-family: var(--font-number);
  font-size: 0.78rem;
  font-weight: 800;
}
.summary-person {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.summary-name {
  font-size: clamp(1.02rem, 1.7vw, 1.24rem);
  font-weight: 800;
  letter-spacing: 0.06em;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.summary-meta {
  font-size: 0.76rem;
  color: var(--color-text-muted);
  letter-spacing: 0.03em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.summary-id {
  font-family: var(--font-code);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}
.summary-fixed {
  margin-left: auto;
  font-size: 0.68rem;
  color: var(--color-accent);
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 50%);
  border-radius: 999px;
  padding: 1px 8px;
}
.summary-check {
  margin-left: auto;
  color: var(--color-accent);
  font-size: 0.86rem;
  font-weight: 900;
  opacity: 0.85;
}
.summary-fixed + .summary-check { margin-left: 8px; }
.summary-foot {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 16px;
}
.summary-note {
  text-align: center;
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
}
.summary-actions {
  display: flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}
.summary-export {
  padding: 9px 18px;
  border-radius: 999px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 50%);
  background: color-mix(in oklch, var(--color-surface-2), transparent 20%);
  color: var(--color-text);
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  transition: transform 160ms ease, box-shadow 160ms ease, background 160ms ease;
}
.summary-export:hover { transform: translateY(-1px); box-shadow: 0 8px 22px rgb(0 0 0 / 22%); }
.summary-export.primary {
  border-color: transparent;
  background: linear-gradient(135deg, var(--color-primary), color-mix(in oklch, var(--color-primary), var(--color-accent) 55%));
  color: #fff;
  box-shadow: 0 8px 24px color-mix(in oklch, var(--color-accent), transparent 62%);
}
@keyframes summary-in {
  0% { opacity: 0; transform: scale(0.94) translateY(18px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes row-in {
  from { opacity: 0; transform: translateX(-14px); }
  to { opacity: 1; transform: translateX(0); }
}
@media (max-width: 560px) {
  .summary-list.dense { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .prize-summary, .summary-row { animation: none; }
}
</style>

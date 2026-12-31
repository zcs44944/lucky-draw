<script setup lang="ts">
import { computed } from 'vue'
import ConfettiBurst from '@/components/stage/ConfettiBurst.vue'
import { exportWinnersCsv, exportWinnersXlsx } from '@/utils/io'
import { usePrizeStore } from '@/stores/prize'
import { useDrawStore } from '@/stores/draw'
import { useToast } from '@/composables/useToast'
import { useTheme } from '@/composables/useTheme'
import { useSettingsStore } from '@/stores/settings'

const emit = defineEmits<{ restart: [] }>()
const theme = useTheme()
const settingsStore = useSettingsStore()
const prizeStore = usePrizeStore()
const drawStore = useDrawStore()
const toast = useToast()

const ranked = computed(() =>
  prizeStore.sorted
    .map((prize) => ({
      prize,
      result: drawStore.runResults.find((r) => r.prizeId === prize.id) ?? null,
    }))
    .filter((item) => item.result !== null),
)

const totalWinners = computed(() =>
  ranked.value.reduce((sum, item) => sum + (item.result?.winners.length ?? 0), 0),
)

function exportXlsx() {
  exportWinnersXlsx()
  toast.push('中奖名单 Excel 已导出')
}
function exportCsv() {
  exportWinnersCsv()
  toast.push('中奖名单 CSV 已导出（Excel 可直接打开）')
}
</script>

<template>
  <div class="final-board">
    <div class="final-aurora"></div>
    <ConfettiBurst :count="38" wide />

    <div class="final-head">
      <div class="final-brand">
        <img v-if="theme.logoUrl.value" :src="theme.logoUrl.value" class="final-logo" alt="活动 Logo" />
        <div class="final-titles">
          <div class="eyebrow">{{ settingsStore.settings.activityName || 'LUCKY DRAW' }} · 按奖项排名</div>
          <h2>🎉 中奖名单</h2>
          <p class="final-sub">共 {{ ranked.length }} 个奖项 · {{ totalWinners }} 位幸运中奖者</p>
        </div>
      </div>
      <div class="final-actions">
        <button class="btn btn-primary final-btn" @click="exportXlsx">📊 导出 Excel</button>
        <button class="btn final-btn" @click="exportCsv">📄 导出 CSV</button>
        <button class="btn final-btn ghost" @click="emit('restart')">↩ 返回舞台</button>
      </div>
    </div>

    <div class="rank-list">
      <section
        v-for="(item, index) in ranked"
        :key="item.prize.id"
        class="rank-block"
        :class="{ champion: index === 0 }"
        :style="{ '--i': index }"
      >
        <div class="rank-medal" aria-hidden="true">
          <span>{{ index + 1 }}</span>
        </div>
        <div class="rank-main">
          <div class="rank-title">
            <span class="rank-no">NO.{{ String(index + 1).padStart(2, '0') }}</span>
            <strong>{{ item.prize.name }}</strong>
            <span v-if="item.prize.description" class="rank-desc muted">{{ item.prize.description }}</span>
            <span class="badge">{{ item.result?.winners.length ?? 0 }} 名</span>
          </div>
          <div class="rank-winners">
            <span
              v-for="(w, wi) in item.result?.winners"
              :key="w.id"
              class="rank-chip"
              :class="{ fixed: w.isFixed }"
              :style="{ '--wi': wi }"
            >
              <strong class="chip-name">{{ w.name }}</strong>
              <small v-if="w.department" class="chip-dept">{{ w.department }}</small>
              <small v-if="w.department && w.employeeId" class="chip-sep">·</small>
              <small v-if="w.employeeId" class="chip-id">{{ w.employeeId }}</small>
              <em v-if="w.isFixed">内定</em>
            </span>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.final-board {
  position: relative;
  z-index: 2;
  overflow: hidden;
  width: min(1140px, 92vw);
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 30px 30px 26px;
  border-radius: 28px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 55%);
  background:
    linear-gradient(180deg, color-mix(in oklch, var(--color-accent), transparent 92%), transparent 34%),
    color-mix(in oklch, var(--color-surface), transparent 10%);
  box-shadow: var(--glow), 0 28px 70px rgb(0 0 0 / 34%), inset 0 1px 0 rgb(255 255 255 / 10%);
  backdrop-filter: blur(18px);
  animation: board-in 640ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.final-aurora {
  position: absolute;
  top: -140px;
  left: 50%;
  width: min(820px, 80vw);
  height: 300px;
  transform: translateX(-50%);
  background: radial-gradient(ellipse, color-mix(in oklch, var(--color-accent), transparent 56%), transparent 72%);
  pointer-events: none;
}
.final-head {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
}
.final-brand { display: flex; align-items: center; gap: 16px; min-width: 0; }
.final-logo {
  height: 58px;
  max-width: 140px;
  object-fit: contain;
  padding: 5px 8px;
  border-radius: 14px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-surface), transparent 35%);
}
.final-titles { min-width: 0; }
.eyebrow {
  font-family: var(--font-number);
  font-size: 0.7rem;
  letter-spacing: 0.18em;
  color: var(--color-accent);
  max-width: 540px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.final-head h2 {
  font-size: clamp(1.7rem, 3.2vw, 2.6rem);
  font-weight: 900;
  letter-spacing: 0.08em;
  line-height: 1.16;
  margin-top: 2px;
  background: linear-gradient(180deg, #ffffff 12%, color-mix(in oklch, var(--color-accent), #ffffff 45%) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 22px color-mix(in oklch, var(--color-accent), transparent 68%));
}
[data-theme='minimal'] .final-head h2 {
  background: linear-gradient(180deg, #0f172a 10%, #1d4ed8 100%);
  -webkit-background-clip: text;
  background-clip: text;
  filter: none;
}
.final-sub { font-size: 0.82rem; color: var(--color-text-muted); letter-spacing: 0.05em; margin-top: 3px; }
.final-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.final-btn {
  padding: 10px 18px;
  border-radius: 999px;
  border-color: color-mix(in oklch, var(--color-accent), transparent 52%);
  background: color-mix(in oklch, var(--color-surface-2), transparent 24%);
  backdrop-filter: blur(10px);
  transition: transform 160ms ease, box-shadow 160ms ease;
}
.final-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 10px 24px rgb(0 0 0 / 24%); }
.final-btn.ghost { background: transparent; }
.final-btn.btn-primary {
  border-color: transparent;
  background: linear-gradient(135deg, var(--color-primary), color-mix(in oklch, var(--color-primary), var(--color-accent) 55%));
  box-shadow: 0 10px 28px color-mix(in oklch, var(--color-accent), transparent 62%);
}

.rank-list {
  position: relative;
  z-index: 2;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-right: 8px;
  scrollbar-gutter: stable;
}
.rank-block {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 16px 18px;
  border-radius: 18px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 72%);
  background:
    linear-gradient(90deg, color-mix(in oklch, var(--color-accent), transparent 92%), transparent 42%),
    color-mix(in oklch, var(--color-bg), transparent 18%);
  animation: block-in 560ms cubic-bezier(0.16, 1, 0.3, 1) both;
  animation-delay: calc(var(--i) * 80ms + 120ms);
  transition: border-color 200ms ease, box-shadow 200ms ease;
}
.rank-block.champion {
  border-color: color-mix(in oklch, var(--color-accent), transparent 38%);
  box-shadow: 0 0 34px color-mix(in oklch, var(--color-accent), transparent 82%);
}
.rank-medal {
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: linear-gradient(145deg, color-mix(in oklch, var(--color-accent), transparent 26%), color-mix(in oklch, var(--color-accent), transparent 74%));
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 35%);
  color: #fff;
  font-family: var(--font-number);
  font-weight: 900;
  font-size: 1.06rem;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 25%), 0 6px 16px rgb(0 0 0 / 20%);
}
[data-theme='minimal'] .rank-medal { color: #fff; background: linear-gradient(145deg, #1d4ed8, #3b82f6); border-color: transparent; }
.rank-main { flex: 1; min-width: 0; }
.rank-title { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.rank-no { font-family: var(--font-number); font-size: 0.7rem; color: var(--color-accent); letter-spacing: 0.12em; }
.rank-title strong { font-size: 1.16rem; font-weight: 800; letter-spacing: 0.06em; }
.rank-desc { font-size: 0.8rem; }
.badge {
  margin-left: auto;
  font-size: 0.74rem;
  font-weight: 700;
  padding: 3px 11px;
  border-radius: 999px;
  background: color-mix(in oklch, var(--color-accent), transparent 82%);
  color: var(--color-accent);
  white-space: nowrap;
}
.rank-winners { display: flex; flex-wrap: wrap; gap: 8px; }
.rank-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 14px;
  border-radius: 12px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-surface-2), transparent 16%);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 6%);
  animation: chip-in 460ms cubic-bezier(0.16, 1, 0.3, 1) both;
  animation-delay: calc(var(--i) * 80ms + var(--wi) * 45ms + 220ms);
  transition: transform 160ms ease, border-color 160ms ease;
}
.rank-chip:hover { transform: translateY(-2px); border-color: color-mix(in oklch, var(--color-accent), transparent 40%); }
.rank-chip.fixed { border-color: color-mix(in oklch, var(--color-accent), transparent 46%); }
.chip-name { font-size: 0.98rem; font-weight: 800; letter-spacing: 0.04em; }
.chip-dept { font-weight: 400; font-size: 0.74rem; color: var(--color-text-muted); }
.chip-sep { font-weight: 400; font-size: 0.74rem; color: var(--color-text-muted); margin: 0 -3px; }
.chip-id {
  font-family: var(--font-code);
  font-variant-numeric: tabular-nums;
  font-weight: 400;
  font-size: 0.68rem;
  color: var(--color-text-muted);
  letter-spacing: 0.02em;
}
.rank-chip em { font-style: normal; font-size: 0.64rem; color: var(--color-accent); border: 1px solid color-mix(in oklch, var(--color-accent), transparent 55%); border-radius: 999px; padding: 0 6px; }

@keyframes board-in {
  from { opacity: 0; transform: translateY(26px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes block-in {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes chip-in {
  from { opacity: 0; transform: translateY(8px) scale(0.94); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
@media (prefers-reduced-motion: reduce) {
  .final-board, .rank-block, .rank-chip { animation: none; }
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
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
    <div class="final-head">
      <div class="final-brand">
        <img v-if="theme.logoUrl.value" :src="theme.logoUrl.value" class="final-logo" alt="活动 Logo" />
        <div>
          <div class="eyebrow">{{ settingsStore.settings.activityName || 'LUCKY DRAW' }} · 按奖项排名</div>
          <h2>🎉 中奖名单</h2>
        </div>
      </div>
      <div class="row">
        <button class="btn btn-primary" @click="exportXlsx">📊 导出 Excel</button>
        <button class="btn" @click="exportCsv">📄 导出 CSV</button>
        <button class="btn" @click="emit('restart')">↩ 返回舞台</button>
      </div>
    </div>

    <div class="rank-list">
      <section v-for="(item, index) in ranked" :key="item.prize.id" class="rank-block">
        <div class="rank-title">
          <span class="rank-no">NO.{{ String(index + 1).padStart(2, '0') }}</span>
          <strong>{{ item.prize.name }}</strong>
          <span class="muted">{{ item.prize.description }}</span>
          <span class="badge">{{ item.result?.winners.length ?? 0 }} 名</span>
        </div>
        <div class="rank-winners">
          <span v-for="w in item.result?.winners" :key="w.id" class="rank-chip">
            {{ w.name }}
            <small v-if="w.department">{{ w.department }}</small>
            <em v-if="w.isFixed">内定</em>
          </span>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.final-board {
  position: relative;
  z-index: 2;
  width: min(1100px, 92vw);
  max-height: 86vh;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 28px;
  border-radius: 22px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-surface), transparent 12%);
  box-shadow: var(--glow);
  backdrop-filter: blur(14px);
}
.final-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.final-brand { display: flex; align-items: center; gap: 14px; min-width: 0; }
.final-logo { height: 48px; max-width: 120px; object-fit: contain; }
.eyebrow { font-family: var(--font-number); font-size: 0.72rem; letter-spacing: 0.16em; color: var(--color-accent); max-width: 520px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.final-head h2 { font-size: clamp(1.6rem, 3vw, 2.4rem); font-weight: 900; }
.rank-list { overflow-y: auto; display: flex; flex-direction: column; gap: 14px; padding-right: 4px; }
.rank-block {
  padding: 14px 18px;
  border-radius: 14px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-bg), transparent 20%);
}
.rank-title { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }
.rank-no { font-family: var(--font-number); font-size: 0.75rem; color: var(--color-accent); letter-spacing: 0.12em; }
.rank-title strong { font-size: 1.15rem; }
.badge {
  margin-left: auto;
  font-size: 0.74rem;
  padding: 2px 9px;
  border-radius: 999px;
  background: color-mix(in oklch, var(--color-accent), transparent 82%);
  color: var(--color-accent);
}
.rank-winners { display: flex; flex-wrap: wrap; gap: 8px; }
.rank-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 10px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-surface-2), transparent 20%);
  font-weight: 700;
}
.rank-chip small { font-weight: 400; font-size: 0.72rem; color: var(--color-text-muted); }
.rank-chip em { font-style: normal; font-size: 0.65rem; color: var(--color-accent); }
</style>

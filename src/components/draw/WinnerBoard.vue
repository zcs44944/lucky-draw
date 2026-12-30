<script setup lang="ts">
import { computed, ref } from 'vue'
import type { DrawResult, RevealMode } from '@/types'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { captureElement } from '@/utils/export'

const props = defineProps<{ result: DrawResult | null; mode: RevealMode }>()
const settingsStore = useSettingsStore()
const toast = useToast()
const board = ref<HTMLElement | null>(null)
const revealedCount = ref(0)

const shownWinners = computed(() => {
  if (!props.result) return []
  return props.mode === 'sequential'
    ? props.result.winners.slice(0, revealedCount.value)
    : props.result.winners
})

function revealNext() {
  if (!props.result) return
  revealedCount.value = Math.min(props.result.winners.length, revealedCount.value + 1)
}

async function exportImage() {
  if (!board.value) return
  try {
    await captureElement(board.value, `${settingsStore.settings.activityName}-中奖名单`)
    toast.push('结果截图已下载')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '截图失败')
  }
}

defineExpose({ revealNext, exportImage })
</script>

<template>
  <div ref="board" class="winner-board">
    <template v-if="result">
      <div class="board-head">
        <span class="badge">🎉 {{ result.prizeName }}</span>
        <span class="muted">{{ shownWinners.length }} / {{ result.winners.length }} 位中奖者</span>
      </div>
      <div class="winner-grid">
        <div v-for="(winner, i) in shownWinners" :key="winner.id" class="winner-card">
          <div class="winner-index">{{ String(i + 1).padStart(2, '0') }}</div>
          <div class="winner-name">{{ winner.name }}</div>
          <div class="muted" style="font-size: 0.78rem">
            {{ winner.department ?? '—' }} <template v-if="winner.employeeId">· {{ winner.employeeId }}</template>
          </div>
          <span v-if="winner.isFixed" class="badge fixed">预先指定</span>
        </div>
      </div>
      <div v-if="mode === 'sequential' && shownWinners.length < result.winners.length" class="row" style="margin-top: 12px">
        <button class="btn btn-primary" @click="revealNext">揭晓下一位 →</button>
      </div>
    </template>
    <div v-else class="board-placeholder">点击下方「开始抽奖」，中奖名单将在此揭晓 ✨</div>
  </div>
</template>

<style scoped>
.winner-board {
  min-height: 220px;
  padding: 18px;
  border-radius: 16px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-bg), transparent 18%);
}
.board-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.winner-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
.winner-card {
  position: relative;
  padding: 14px 12px;
  border-radius: 12px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 60%);
  background: linear-gradient(160deg, color-mix(in oklch, var(--color-primary), transparent 60%), color-mix(in oklch, var(--color-surface), transparent 10%));
  text-align: center;
  animation: winner-in var(--anim-duration-slow) ease both;
}
.winner-index { font-size: 0.7rem; color: var(--color-accent); letter-spacing: 0.15em; }
.winner-name { font-size: 1.35rem; font-weight: 800; margin: 4px 0; }
.badge.fixed {
  margin-top: 6px;
  background: color-mix(in oklch, var(--color-accent), transparent 80%);
}
.board-placeholder {
  display: grid;
  place-items: center;
  min-height: 180px;
  color: var(--color-text-muted);
  font-size: 0.92rem;
}
@keyframes winner-in {
  from { opacity: 0; transform: translateY(14px) scale(0.96); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
</style>

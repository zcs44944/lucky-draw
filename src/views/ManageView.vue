<script setup lang="ts">
import { computed } from 'vue'
import ParticipantPanel from '@/components/manage/ParticipantPanel.vue'
import PrizePanel from '@/components/manage/PrizePanel.vue'
import { useParticipantStore } from '@/stores/participant'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { useSettingsStore } from '@/stores/settings'

const participantStore = useParticipantStore()
const historyStore = useDrawHistoryStore()
const settingsStore = useSettingsStore()

const winnerIds = computed(() => new Set(historyStore.items.flatMap((e) => e.winners.map((w) => w.id))))
const wonCount = computed(() => participantStore.items.filter((p) => winnerIds.value.has(p.id)).length)
const poolCount = computed(() => participantStore.items.length - wonCount.value)
</script>

<template>
  <div class="manage-view">
    <div class="stat-grid" style="margin-bottom: 18px">
      <div class="stat"><div class="stat-value">{{ participantStore.items.length }}</div><div class="stat-label">总人数</div></div>
      <div class="stat"><div class="stat-value">{{ wonCount }}</div><div class="stat-label">已中奖人数</div></div>
      <div class="stat"><div class="stat-value">{{ poolCount }}</div><div class="stat-label">当前有效候选池</div></div>
      <div class="stat"><div class="stat-value">{{ settingsStore.settings.globalNoRepeat ? '开' : '关' }}</div><div class="stat-label">全局不重复中奖</div></div>
    </div>
    <div class="grid-2">
      <ParticipantPanel />
      <PrizePanel />
    </div>
  </div>
</template>

<style scoped>
.manage-view { container-type: inline-size; }
@container (max-width: 860px) {
  .grid-2 { grid-template-columns: 1fr; }
}
</style>

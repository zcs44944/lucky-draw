<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDrawStore } from '@/stores/draw'
import RosterPanel from '@/components/settings/RosterPanel.vue'
import PrizePanel from '@/components/settings/PrizePanel.vue'
import RulesPanel from '@/components/settings/RulesPanel.vue'
import WheelPanel from '@/components/settings/WheelPanel.vue'
import AppearancePanel from '@/components/settings/AppearancePanel.vue'
import AudioPanel from '@/components/settings/AudioPanel.vue'
import DataPanel from '@/components/settings/DataPanel.vue'

const router = useRouter()
const route = useRoute()
const drawStore = useDrawStore()

type SettingsTab = 'roster' | 'wheel' | 'appearance' | 'data'
const initialTab = String(route.query.tab ?? new URLSearchParams(window.location.search).get('tab') ?? '')
const normalizedInitial: SettingsTab =
  initialTab === 'wheel' || initialTab === 'data'
    ? initialTab
    : initialTab === 'general' || initialTab === 'appearance'
      ? 'appearance'
      : 'roster'
const tab = ref<SettingsTab>(normalizedInitial)

const tabs: Array<{ id: SettingsTab; label: string; icon: string }> = [
  { id: 'roster', label: '名单抽奖', icon: '🎯' },
  { id: 'wheel', label: '幸运大转盘', icon: '🎡' },
  { id: 'appearance', label: '外观与配音', icon: '✨' },
  { id: 'data', label: '结果与数据', icon: '📊' },
]
</script>

<template>
  <div class="settings-view">
    <header class="settings-bar">
      <button class="btn back-btn" @click="router.push('/')">← 返回大屏</button>
      <strong class="bar-title">抽奖设置</strong>
      <span class="bar-hint">修改即时保存在这台电脑 · 无需联网</span>
    </header>

    <div class="settings-body">
      <nav class="tab-bar" aria-label="设置分组">
        <button
          v-for="t in tabs"
          :key="t.id"
          class="tab-btn"
          :class="{ active: tab === t.id }"
          @click="tab = t.id"
        >
          <span class="tab-icon">{{ t.icon }}</span>{{ t.label }}
        </button>
      </nav>

      <p v-if="drawStore.isDrawing" class="drawing-banner">
        抽奖正在进行或等待主持人继续，部分名单与奖项修改已锁定；返回大屏完成抽奖后再修改。
      </p>

      <div v-show="tab === 'roster'" class="tab-panel">
        <RosterPanel />
        <PrizePanel />
        <RulesPanel />
      </div>
      <div v-show="tab === 'wheel'" class="tab-panel">
        <WheelPanel />
      </div>
      <div v-show="tab === 'appearance'" class="tab-panel">
        <AppearancePanel />
        <AudioPanel />
      </div>
      <div v-show="tab === 'data'" class="tab-panel">
        <DataPanel />
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings-view {
  --color-bg: #f5f7fb;
  --color-surface: #ffffff;
  --color-surface-2: #f1f5f9;
  --color-text: #0f172a;
  --color-text-muted: #64748b;
  --color-border: #e2e8f0;
  --color-primary: #2563eb;
  --color-accent: #2563eb;
  --color-danger: #dc2626;
  --glow: none;
  --font-display: 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif;
  --font-number: system-ui, sans-serif;
  --radius: 16px;
  min-height: 100vh;
  background: linear-gradient(180deg, #eef3fc 0, #f5f7fb 260px);
  color: var(--color-text);
}
.settings-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 13px 28px;
  background: rgb(255 255 255 / 86%);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid rgb(226 232 240 / 85%);
}
.back-btn { background: #fff; }
.bar-title { font-size: 1.05rem; font-weight: 800; letter-spacing: 0.04em; }
.bar-hint { margin-left: auto; font-size: 0.8rem; color: var(--color-text-muted); }

.settings-body { max-width: 960px; margin: 0 auto; padding: 24px 20px 64px; }
.tab-bar {
  display: flex;
  justify-content: center;
  gap: 6px;
  padding: 6px;
  margin-bottom: 22px;
  border-radius: 999px;
  background: #e8eef9;
  border: 1px solid #dfe7f5;
}
.tab-btn {
  flex: 1;
  max-width: 240px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 20px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: #475569;
  font-weight: 700;
  font-size: 0.95rem;
  transition: background 180ms ease, color 180ms ease, box-shadow 180ms ease;
}
.tab-btn:hover { color: #1d4ed8; }
.tab-btn.active {
  background: #ffffff;
  color: #1d4ed8;
  border-color: #e2e8f0;
  box-shadow: 0 4px 14px rgb(30 64 175 / 9%);
}
.tab-icon { font-size: 1.05rem; }
.drawing-banner {
  margin-bottom: 16px;
  padding: 11px 16px;
  border-radius: 12px;
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1e40af;
  font-size: 0.84rem;
}
.tab-panel { display: flex; flex-direction: column; gap: 16px; }

.settings-body :deep(.panel) {
  padding: 22px 24px;
  border-radius: 16px;
  border: 1px solid #e6ebf3;
  background: #ffffff;
  box-shadow: 0 4px 20px rgb(15 23 42 / 4%);
}
.settings-body :deep(.panel-head) { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 16px; }
.settings-body :deep(.panel-head h2) { font-size: 1.12rem; font-weight: 800; letter-spacing: 0.02em; color: #0f172a; }
.settings-body :deep(.panel-head p) { font-size: 0.82rem; margin-top: 4px; color: #64748b; line-height: 1.5; }
.settings-body :deep(.input), .settings-body :deep(.select), .settings-body :deep(.textarea) {
  background: #f8fafc;
  border-color: #e2e8f0;
  transition: border-color 150ms ease, box-shadow 150ms ease, background 150ms ease;
}
.settings-body :deep(.input:focus), .settings-body :deep(.select:focus), .settings-body :deep(.textarea:focus) { background: #fff; }
</style>

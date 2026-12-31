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
      <strong class="bar-title"><span class="bar-mark">⚙</span>抽奖设置</strong>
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
  background:
    radial-gradient(ellipse 80% 420px at 50% -80px, rgb(59 130 246 / 14%), transparent 70%),
    radial-gradient(ellipse 50% 360px at 100% 0%, rgb(14 165 233 / 8%), transparent 70%),
    linear-gradient(180deg, #eef3fc 0, #f6f8fc 280px, #f4f6fb 100%);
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
  background: rgb(255 255 255 / 80%);
  backdrop-filter: blur(18px) saturate(1.2);
  border-bottom: 1px solid rgb(226 232 240 / 80%);
  box-shadow: 0 6px 24px rgb(15 23 42 / 4%);
}
.back-btn {
  background: #fff;
  border-radius: 999px;
  padding: 8px 16px;
  transition: transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease;
}
.back-btn:hover:not(:disabled) { transform: translateX(-2px); box-shadow: 0 6px 16px rgb(15 23 42 / 8%); border-color: #cbd5e1; }
.bar-title { display: inline-flex; align-items: center; gap: 8px; font-size: 1.05rem; font-weight: 800; letter-spacing: 0.04em; }
.bar-mark {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 9px;
  background: linear-gradient(135deg, #2563eb, #38bdf8);
  color: #fff;
  font-size: 0.9rem;
  box-shadow: 0 6px 14px rgb(37 99 235 / 28%);
}
.bar-hint { margin-left: auto; font-size: 0.8rem; color: var(--color-text-muted); }

.settings-body { max-width: 980px; margin: 0 auto; padding: 26px 20px 72px; }
.tab-bar {
  display: flex;
  justify-content: center;
  gap: 6px;
  padding: 6px;
  margin-bottom: 24px;
  border-radius: 999px;
  background: #e9eff9;
  border: 1px solid #dfe7f5;
  box-shadow: inset 0 1px 3px rgb(15 23 42 / 5%);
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
  transition: background 200ms ease, color 200ms ease, box-shadow 220ms ease, transform 180ms ease;
}
.tab-btn:hover { color: #1d4ed8; background: rgb(255 255 255 / 55%); }
.tab-btn:active { transform: scale(0.98); }
.tab-btn.active {
  background: linear-gradient(135deg, #2563eb, #3b82f6);
  color: #ffffff;
  border-color: transparent;
  box-shadow: 0 8px 20px rgb(37 99 235 / 26%), inset 0 1px 0 rgb(255 255 255 / 25%);
}
.tab-icon { font-size: 1.05rem; transition: transform 220ms ease; }
.tab-btn.active .tab-icon { transform: scale(1.12); }
.drawing-banner {
  margin-bottom: 16px;
  padding: 11px 16px;
  border-radius: 14px;
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1e40af;
  font-size: 0.84rem;
  box-shadow: 0 4px 14px rgb(37 99 235 / 8%);
}
.tab-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
  animation: panel-in 360ms cubic-bezier(0.16, 1, 0.3, 1);
}

.settings-body :deep(.panel) {
  position: relative;
  padding: 24px 26px;
  border-radius: 18px;
  border: 1px solid #e5ebf4;
  background: #ffffff;
  box-shadow: 0 2px 4px rgb(15 23 42 / 2%), 0 10px 32px rgb(15 23 42 / 5%);
  transition: box-shadow 220ms ease, border-color 220ms ease;
}
.settings-body :deep(.panel:hover) { border-color: #dbe6f5; box-shadow: 0 2px 4px rgb(15 23 42 / 2%), 0 14px 38px rgb(15 23 42 / 7%); }
.settings-body :deep(.panel-head) { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 18px; }
.settings-body :deep(.panel-head h2) {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 1.12rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: #0f172a;
}
.settings-body :deep(.panel-head h2)::before {
  content: '';
  width: 4px;
  height: 18px;
  border-radius: 99px;
  background: linear-gradient(180deg, #2563eb, #60a5fa);
  box-shadow: 0 0 10px rgb(37 99 235 / 35%);
  flex-shrink: 0;
}
.settings-body :deep(.panel-head p) { font-size: 0.82rem; margin-top: 5px; color: #64748b; line-height: 1.55; }
.settings-body :deep(.input), .settings-body :deep(.select), .settings-body :deep(.textarea) {
  background: #f8fafc;
  border-color: #e2e8f0;
  transition: border-color 160ms ease, box-shadow 160ms ease, background 160ms ease;
}
.settings-body :deep(.input:hover), .settings-body :deep(.select:hover), .settings-body :deep(.textarea:hover) { border-color: #cbd5e1; }
.settings-body :deep(.input:focus), .settings-body :deep(.select:focus), .settings-body :deep(.textarea:focus) {
  background: #fff;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgb(59 130 246 / 14%);
}
.settings-body :deep(.btn) {
  border-radius: 10px;
  transition: transform 160ms ease, box-shadow 160ms ease, background 160ms ease, border-color 160ms ease;
}
.settings-body :deep(.btn:hover:not(:disabled)) { transform: translateY(-1px); box-shadow: 0 6px 16px rgb(15 23 42 / 8%); }
.settings-body :deep(.btn-primary) { box-shadow: 0 6px 16px rgb(37 99 235 / 24%); }
.settings-body :deep(.btn-primary:hover:not(:disabled)) { box-shadow: 0 10px 22px rgb(37 99 235 / 32%); }
.settings-body :deep(.pretty-switch .track) { background: #cbd5e1; }
.settings-body :deep(.pretty-switch input:checked + .track) { background: linear-gradient(135deg, #2563eb, #3b82f6); }
@keyframes panel-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (max-width: 720px) {
  .settings-bar { padding: 11px 14px; }
  .bar-hint { display: none; }
  .tab-bar { overflow-x: auto; justify-content: flex-start; }
  .tab-btn { flex: 0 0 auto; padding: 10px 14px; font-size: 0.86rem; }
  .settings-body { padding: 18px 12px 56px; }
  .settings-body :deep(.panel) { padding: 18px 16px; }
}
</style>

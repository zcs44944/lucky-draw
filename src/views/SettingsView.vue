<script setup lang="ts">
import { useRouter } from 'vue-router'
import RosterPanel from '@/components/settings/RosterPanel.vue'
import PrizePanel from '@/components/settings/PrizePanel.vue'
import RulesPanel from '@/components/settings/RulesPanel.vue'
import AppearancePanel from '@/components/settings/AppearancePanel.vue'
import AudioPanel from '@/components/settings/AudioPanel.vue'
import DataPanel from '@/components/settings/DataPanel.vue'
import WheelPanel from '@/components/settings/WheelPanel.vue'

const router = useRouter()
</script>

<template>
  <div class="settings-view">
    <header class="settings-bar">
      <button class="btn" @click="router.push('/')">← 返回大屏</button>
      <strong>设置</strong>
      <span class="muted">人员、奖项、规则与数据都在这里</span>
    </header>

    <div class="settings-body">
      <h1>抽奖设置</h1>
      <p class="intro">按顺序完成下方 1～3 项即可开始；主大屏只需点「开始抽奖」。</p>
      <RosterPanel />
      <PrizePanel />
      <RulesPanel />
      <WheelPanel />
      <AppearancePanel />
      <AudioPanel />
      <DataPanel />
    </div>
  </div>
</template>

<style scoped>
.settings-view {
  /* 设置页统一使用简洁明亮的 neutral 样式，与舞台的视觉风格区分 */
  --color-bg: #f8fafc;
  --color-surface: #ffffff;
  --color-surface-2: #f1f5f9;
  --color-text: #0f172a;
  --color-text-muted: #64748b;
  --color-border: #e2e8f0;
  --color-primary: #1d4ed8;
  --color-accent: #2563eb;
  --color-danger: #dc2626;
  --font-display: 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif;
  --font-number: system-ui, sans-serif;
  --glow: none;
  --radius: 12px;
  min-height: 100vh;
  background: var(--color-bg);
  color: var(--color-text);
}
.settings-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 24px;
  background: #fff;
  border-bottom: 1px solid var(--color-border);
}
.settings-bar .muted { margin-left: auto; font-size: 0.8rem; }
.settings-body { max-width: 920px; margin: 0 auto; padding: 28px 20px 60px; display: flex; flex-direction: column; gap: 16px; }
.settings-body h1 { font-size: 1.5rem; font-weight: 800; }
.intro { font-size: 0.86rem; color: var(--color-text-muted); margin-top: -8px; }
.panel {
  padding: 20px;
  border-radius: 12px;
  border: 1px solid var(--color-border);
  background: #fff;
}
.panel-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.panel-head h2 { font-size: 1.05rem; font-weight: 750; }
.panel-head p { font-size: 0.8rem; margin-top: 2px; }
</style>

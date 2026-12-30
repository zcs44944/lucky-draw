<script setup lang="ts">
import { useBootstrap } from '@/composables/useBootstrap'
import { useToast } from '@/composables/useToast'
import { usePwa } from '@/composables/usePwa'

const { messages } = useToast()
const { versionOutdated, resetVersion, ignoreVersion } = useBootstrap()
const { needRefresh, refresh } = usePwa()
</script>

<template>
  <div class="app-root">
    <div v-if="needRefresh" class="update-bar">
      <span>🆕 新版本已就绪，点击刷新以更新离线缓存</span>
      <button class="btn" @click="refresh">刷新</button>
    </div>
    <div v-if="versionOutdated" class="update-bar warn">
      <span>配置版本过旧，可选择重置或忽略继续</span>
      <div class="row">
        <button class="btn" @click="resetVersion">重置</button>
        <button class="btn" @click="ignoreVersion">忽略</button>
      </div>
    </div>
    <RouterView />
    <Teleport to="body">
      <div v-for="m in messages" :key="m.id" class="toast" :class="{ error: m.type === 'error' }">
        {{ m.text }}
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.app-root { min-height: 100vh; }
.update-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 900;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 14px;
  padding: 8px 16px;
  font-size: 0.84rem;
  background: color-mix(in oklch, var(--color-primary), black 40%);
  color: #fff;
}
.update-bar.warn { top: 44px; background: #9f1239; }
</style>

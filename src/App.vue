<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useBootstrap } from '@/composables/useBootstrap'
import { useToast } from '@/composables/useToast'

const route = useRoute()
const showChrome = computed(() => route.name !== 'admin')
const { messages } = useToast()
const { versionOutdated, resetVersion, ignoreVersion } = useBootstrap()
</script>

<template>
  <div class="app-shell">
    <header v-if="showChrome" class="topbar">
      <div class="brand">
        <div class="brand-logo" aria-hidden="true">🎉</div>
        <div>
          <div class="brand-title">LuckyDraw · 年会抽奖</div>
          <div class="brand-sub">Local First · Auditable</div>
        </div>
      </div>
      <nav class="nav">
        <RouterLink to="/">🎲 抽奖</RouterLink>
        <RouterLink to="/manage">👥 名单与奖项</RouterLink>
        <RouterLink to="/settings">⚙️ 设置</RouterLink>
      </nav>
    </header>

    <main>
      <div v-if="versionOutdated" class="card version-banner">
        <span>配置版本过旧，可选择重置或忽略继续。</span>
        <div class="row">
          <button class="btn btn-danger" @click="resetVersion">重置本地数据</button>
          <button class="btn" @click="ignoreVersion">忽略并继续</button>
        </div>
      </div>
      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <footer v-if="showChrome" class="footer">
      LuckyDraw · MIT 开源 · 纯前端零后端 · 数据仅保存在你的浏览器中
    </footer>

    <Teleport to="body">
      <div v-for="m in messages" :key="m.id" class="toast" :class="{ error: m.type === 'error' }">
        {{ m.text }}
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.version-banner {
  margin-bottom: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  border-color: var(--color-danger);
}
</style>

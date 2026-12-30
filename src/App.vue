<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const showChrome = computed(() => route.name !== 'admin')
</script>

<template>
  <div class="app-shell" :class="{ 'stage-mode': !showChrome }">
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
      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <footer v-if="showChrome" class="footer">
      LuckyDraw · MIT 开源 · 纯前端零后端 · 数据仅保存在你的浏览器中
    </footer>
  </div>
</template>

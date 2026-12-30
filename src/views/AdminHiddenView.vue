<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { useAdminGate } from '@/composables/useAdminGate'
import AdminPanel from '@/components/admin/AdminPanel.vue'

const router = useRouter()
const settingsStore = useSettingsStore()
const gate = useAdminGate()
const secretInput = ref('')
const errorMsg = ref('')
const allowed = computed(() => settingsStore.settings.enableAdmin)

onMounted(() => {
  if (allowed.value) gate.checkUrlSecret()
})

function submit() {
  if (gate.unlock(secretInput.value)) {
    errorMsg.value = ''
    secretInput.value = ''
  } else {
    errorMsg.value = '密钥错误或未设置密钥'
  }
}
</script>

<template>
  <div v-if="!allowed" class="card closed">
    <h1 class="card-title">🔒 定向配置模块已关闭</h1>
    <p class="muted">总开关关闭时隐藏全部入口与页面，算法层直接忽略必中 / 排除表。</p>
    <button class="btn btn-primary" @click="router.push('/')">返回抽奖</button>
  </div>
  <div v-else-if="!gate.unlocked.value" class="card closed">
    <h1 class="card-title">🔐 入口校验</h1>
    <p class="muted">密钥仅用于简易入口校验，明文存储，不是安全机制。</p>
    <div class="row">
      <input v-model="secretInput" class="input" style="max-width: 260px" type="password" placeholder="输入访问密钥" @keyup.enter="submit" />
      <button class="btn btn-primary" @click="submit">进入</button>
    </div>
    <p v-if="errorMsg" class="error-text">{{ errorMsg }}</p>
  </div>
  <AdminPanel v-else />
</template>

<style scoped>
.closed { max-width: 560px; margin: 40px auto; text-align: center; padding: 32px; }
.error-text { color: var(--color-danger); margin-top: 10px; font-size: 0.82rem; }
</style>

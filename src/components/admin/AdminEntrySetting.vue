<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { useAdminGate } from '@/composables/useAdminGate'
import { useToast } from '@/composables/useToast'
import ModalDialog from '@/components/common/ModalDialog.vue'

const settingsStore = useSettingsStore()
const gate = useAdminGate()
const toast = useToast()
const router = useRouter()

const open = ref(false)
const secretInput = ref('')
const errorMsg = ref('')

function enter() {
  if (!settingsStore.settings.enableAdmin) {
    open.value = true
    return
  }
  router.push('/admin')
}

function enableWithSecret() {
  if (!secretInput.value.trim()) {
    errorMsg.value = '请先设置一个简易访问密钥'
    return
  }
  settingsStore.update({ adminSecret: secretInput.value.trim(), enableAdmin: true })
  gate.unlock(secretInput.value.trim())
  secretInput.value = ''
  errorMsg.value = ''
  open.value = false
  toast.push('已开启定向配置模块；如需彻底关闭请使用「重置为空」按钮')
  void router.push('/admin')
}

function resetSecret() {
  settingsStore.resetAdminSecret()
  gate.lock()
  toast.push('已清空 adminSecret 并关闭定向配置入口')
}
</script>

<template>
  <section class="card">
    <h2 class="card-title">🔍 定向配置入口</h2>
    <p class="muted" style="font-size: 0.8rem">
      默认关闭。开启后名单变更写入本地审计日志，密钥明文存储、仅作简易入口校验，非安全机制；可整体删除 <code>src/components/admin/</code> 彻底移除能力。
    </p>
    <div class="row" style="margin-top: 12px">
      <button class="btn" @click="enter">
        {{ settingsStore.settings.enableAdmin ? '🔐 输入密钥进入' : '开启定向配置…' }}
      </button>
      <button class="btn btn-danger" @click="resetSecret">重置 adminSecret 为空并关闭</button>
    </div>

    <ModalDialog :open="open" title="设置定向配置访问密钥" width="460px" @close="open = false">
      <p class="muted" style="font-size: 0.82rem; margin-bottom: 10px">
        仅简易入口校验，非安全机制。请勿使用高敏感密钥。
      </p>
      <input v-model="secretInput" class="input" type="password" placeholder="自定义密钥" @keyup.enter="enableWithSecret" />
      <p v-if="errorMsg" class="error-text">{{ errorMsg }}</p>
      <template #footer>
        <button class="btn" @click="open = false">取消</button>
        <button class="btn btn-primary" @click="enableWithSecret">开启并进入</button>
      </template>
    </ModalDialog>
  </section>
</template>

<style scoped>
code { color: var(--color-accent); }
.error-text { color: var(--color-danger); font-size: 0.8rem; margin-top: 8px; }
</style>

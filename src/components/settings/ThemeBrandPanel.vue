<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { THEMES, useTheme } from '@/composables/useTheme'

const settingsStore = useSettingsStore()
const theme = useTheme()
const toast = useToast()
const logoUrl = ref<string | null>(null)
const tint = ref('')

async function refreshLogo() {
  if (logoUrl.value) URL.revokeObjectURL(logoUrl.value)
  logoUrl.value = await theme.getLogoUrl()
}
onMounted(() => {
  theme.applyTheme()
  tint.value = localStorage.getItem('luckydraw:primaryTint') ?? ''
  void refreshLogo()
})
onBeforeUnmount(() => {
  if (logoUrl.value) URL.revokeObjectURL(logoUrl.value)
})

async function onLogoFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    await theme.saveLogo(file)
    await refreshLogo()
    toast.push('Logo 已保存（>2MB 自动压缩至长边 512px）')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : 'Logo 上传失败')
  }
}

function applyTint() {
  theme.setTint(tint.value.trim() || null)
  toast.push('主色微调已更新')
}
</script>

<template>
  <section class="card">
    <h2 class="card-title">🎨 主题与品牌</h2>
    <div class="field">
      <span>活动名称</span>
      <input
        class="input"
        :value="settingsStore.settings.activityName"
        @input="settingsStore.update({ activityName: ($event.target as HTMLInputElement).value })"
      />
    </div>

    <div class="field" style="margin-top: 14px"><span>内置主题</span></div>
    <div class="theme-grid">
      <button
        v-for="t in THEMES"
        :key="t.id"
        class="theme-card"
        :class="{ active: theme.current.value === t.id }"
        @click="theme.setTheme(t.id)"
      >
        <span class="theme-icon">{{ t.icon }}</span>
        <span>{{ t.label }}</span>
      </button>
    </div>

    <div class="grid-2" style="margin-top: 14px">
      <div class="field">
        <span>Logo（存 IndexedDB，限制 2MB，超限自动压缩）</span>
        <div class="row">
          <img v-if="logoUrl" :src="logoUrl" alt="活动 Logo" class="logo-preview" />
          <label class="btn">🖼️ 上传 Logo <input type="file" accept="image/*" hidden @change="onLogoFile" /></label>
        </div>
      </div>
      <div class="field">
        <span>可选主色微调（OKLCH / HEX）</span>
        <div class="row">
          <input v-model="tint" class="input" placeholder="如 oklch(55% 0.2 280)" />
          <button class="btn" @click="applyTint">应用</button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.theme-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.theme-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px;
  border-radius: 12px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-bg), transparent 25%);
}
.theme-card.active { border-color: var(--color-accent); background: color-mix(in oklch, var(--color-primary), transparent 60%); }
.theme-icon { font-size: 1.5rem; }
.logo-preview { width: 48px; height: 48px; object-fit: cover; border-radius: 10px; }
</style>

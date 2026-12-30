<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { THEMES, useTheme } from '@/composables/useTheme'

const settingsStore = useSettingsStore()
const theme = useTheme()
const toast = useToast()
const logoUrl = ref<string | null>(null)

onMounted(async () => {
  theme.applyTheme()
  logoUrl.value = await theme.getLogoUrl()
})
onBeforeUnmount(() => {
  if (logoUrl.value) URL.revokeObjectURL(logoUrl.value)
})

async function onLogo(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    await theme.saveLogo(file)
    if (logoUrl.value) URL.revokeObjectURL(logoUrl.value)
    logoUrl.value = await theme.getLogoUrl()
    toast.push('Logo 已保存')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '上传失败')
  }
}
</script>

<template>
  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>外观与主题</h2>
        <p class="muted">三套完全不同的舞台背景与光效风格，可上传活动 Logo</p>
      </div>
    </div>

    <div class="field"><span>活动名称（显示在大屏标题）</span></div>
    <input
      class="input"
      style="max-width: 360px; margin-top: 6px"
      :value="settingsStore.settings.activityName"
      @input="settingsStore.update({ activityName: ($event.target as HTMLInputElement).value })"
    />

    <div class="theme-cards">
      <button
        v-for="t in THEMES"
        :key="t.id"
        class="theme-card"
        :class="[`preview-${t.id}`, { active: theme.current.value === t.id }]"
        @click="theme.setTheme(t.id)"
      >
        <span class="thumb">
          <span class="thumb-title">{{ t.icon }} {{ t.label }}</span>
          <span class="thumb-scene">
            <i class="mini-orb"><b></b><b></b><b></b><b></b><b></b></i>
            <i class="mini-arc"></i>
          </span>
        </span>
        <strong>{{ t.label }}</strong>
        <small class="muted">{{ t.desc }}</small>
      </button>
    </div>

    <div class="row" style="margin-top: 16px">
      <label class="field">
        <span>活动 Logo（选填，超过 2MB 自动压缩）</span>
        <div class="row" style="margin-top: 6px">
          <img v-if="logoUrl" :src="logoUrl" alt="Logo" style="width: 40px; height: 40px; border-radius: 8px; object-fit: cover" />
          <label class="btn">上传图片 <input type="file" accept="image/*" hidden @change="onLogo" /></label>
        </div>
      </label>
    </div>
  </section>
</template>

<style scoped>
.field { font-size: 0.82rem; color: var(--color-text-muted); }
.theme-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; margin-top: 16px; }
.theme-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
  padding: 10px;
  border-radius: 12px;
  border: 2px solid var(--color-border);
  background: var(--color-bg);
}
.theme-card.active { border-color: var(--color-accent); }
.thumb {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 88px;
  padding: 10px;
  border-radius: 8px;
  overflow: hidden;
}
.preview-tech .thumb { background: radial-gradient(circle at 50% 20%, #164e63, #020617); color: #67e8f9; }
.preview-festive .thumb { background: radial-gradient(circle at 50% 10%, #991b1b, #450a0a); color: #fde68a; }
.preview-minimal .thumb { background: linear-gradient(160deg, #ffffff, #e2e8f0); color: #1e293b; }
.thumb-title { font-size: 0.78rem; font-weight: 700; }
.thumb-scene { position: relative; height: 48px; display: flex; align-items: center; justify-content: center; }
.mini-orb {
  position: relative;
  width: 42px; height: 42px;
  border-radius: 50%;
  border: 1.5px solid currentColor;
  box-shadow: 0 0 12px currentColor;
}
.mini-orb b { position: absolute; width: 5px; height: 5px; border-radius: 99px; background: currentColor; }
.mini-orb b:nth-child(1) { left: 10px; top: 10px; }
.mini-orb b:nth-child(2) { left: 24px; top: 14px; }
.mini-orb b:nth-child(3) { left: 14px; top: 26px; }
.mini-orb b:nth-child(4) { left: 27px; top: 27px; }
.mini-orb b:nth-child(5) { left: 20px; top: 20px; }
.mini-arc {
  position: absolute;
  bottom: -8px;
  width: 120px; height: 24px;
  border-radius: 50% 50% 0 0;
  border-top: 2px solid currentColor;
  opacity: 0.7;
}
.theme-card strong { font-size: 0.9rem; }
.theme-card small { font-size: 0.75rem; }
</style>

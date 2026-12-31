<script setup lang="ts">
import { onMounted } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { THEMES, useTheme } from '@/composables/useTheme'
import { useIntro } from '@/composables/useIntro'

const settingsStore = useSettingsStore()
const theme = useTheme()
const intro = useIntro()
const toast = useToast()
const introPreviewHref = `${import.meta.env.BASE_URL}?intro=1#/`

onMounted(() => {
  theme.applyTheme()
})

async function onLogo(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    await theme.saveLogo(file)
    toast.push('Logo 已保存，大屏左上角与主舞台已同步显示')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '上传失败')
  }
}

async function clearLogo() {
  await theme.removeLogo()
  toast.push('已移除活动 Logo')
}

async function onIntroVideo(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    await intro.saveIntroVideo(file)
    toast.push('开场视频已保存，下次进入主舞台将自动播放并替换内置开场')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '上传失败')
  }
}

async function clearIntroVideo() {
  await intro.removeIntroVideo()
  toast.push('已移除自定义视频，恢复为当前主题的内置开场')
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

    <div class="field"><span>活动名称（显示在大屏左上角品牌位与中奖总榜）</span></div>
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

    <div class="logo-row">
      <div class="field">
        <span>活动 Logo（选填，上传后自动显示在大屏左上角、待机标题区、开场秀与中奖总榜；超过 2MB 自动压缩）</span>
        <div class="row" style="margin-top: 8px">
          <div class="logo-preview">
            <img v-if="theme.logoUrl.value" :src="theme.logoUrl.value" alt="Logo" />
            <span v-else class="logo-placeholder">无 Logo</span>
          </div>
          <label class="btn">上传 / 更换 Logo <input type="file" accept="image/*" hidden @change="onLogo" /></label>
          <button v-if="theme.logoUrl.value" type="button" class="btn" @click="clearLogo">移除 Logo</button>
        </div>
      </div>
    </div>

    <div class="intro-card">
      <div class="intro-head">
        <div>
          <strong>开场秀（启动时先播放）</strong>
          <p class="muted">三套主题各有专属大 Logo 开场动画；也可上传视频替换。播放结束后点击「开启年度盛典」进入主舞台</p>
        </div>
        <label class="pretty-switch" title="启动时播放开场秀">
          <input
            type="checkbox"
            :checked="settingsStore.settings.introEnabled"
            @change="settingsStore.update({ introEnabled: ($event.target as HTMLInputElement).checked })"
          />
          <span class="track"></span>
        </label>
      </div>

      <div class="intro-mode">
        <template v-if="settingsStore.settings.introVideoKey">
          <span class="intro-tag custom">🎬 自定义视频</span>
          <span class="intro-file" :title="settingsStore.settings.introVideoName">{{ settingsStore.settings.introVideoName || '已上传的开场视频' }}</span>
          <button type="button" class="btn" @click="clearIntroVideo">移除视频</button>
        </template>
        <template v-else>
          <span class="intro-tag">✨ 内置主题开场</span>
          <span class="muted intro-file">当前随主题切换：{{ THEMES.find((t) => t.id === theme.current.value)?.label }}</span>
        </template>
        <label class="btn">
          {{ settingsStore.settings.introVideoKey ? '更换视频' : '上传开场视频' }}
          <input type="file" accept="video/mp4,video/webm,video/quicktime,video/ogg" hidden @change="onIntroVideo" />
        </label>
        <a class="btn" :href="introPreviewHref" target="_blank" rel="noopener">预览开场</a>
      </div>
      <p class="intro-tip muted">推荐 MP4(H.264) 或 WebM，单个文件不超过 80MB；视频将随本机数据一起保存，不会上传到任何服务器。</p>
    </div>
  </section>
</template>

<style scoped>
.field { font-size: 0.82rem; color: var(--color-text-muted); }
.logo-row { margin-top: 18px; }
.logo-preview {
  width: 56px;
  height: 48px;
  border-radius: 10px;
  border: 1px solid var(--color-border);
  background: var(--color-bg);
  display: grid;
  place-items: center;
  overflow: hidden;
}
.logo-preview img { max-width: 92%; max-height: 88%; object-fit: contain; }
.logo-placeholder { font-size: 0.72rem; color: var(--color-text-muted); }
.theme-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; margin-top: 16px; }
.theme-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
  padding: 10px;
  border-radius: 14px;
  border: 2px solid var(--color-border);
  background: var(--color-bg);
  transition: transform 180ms ease, border-color 180ms ease, box-shadow 200ms ease;
}
.theme-card:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgb(15 23 42 / 9%); }
.theme-card.active {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px rgb(37 99 235 / 10%), 0 10px 24px rgb(15 23 42 / 8%);
}
.theme-card.active::after {
  content: '✓';
  position: absolute;
  right: 14px;
  top: 14px;
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #2563eb;
  color: #fff;
  font-size: 0.74rem;
  font-weight: 900;
  box-shadow: 0 4px 10px rgb(37 99 235 / 35%);
}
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
.intro-card {
  margin-top: 18px;
  padding: 16px 18px;
  border-radius: 14px;
  border: 1px solid var(--color-border);
  background: var(--color-bg);
}
.intro-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.intro-head strong { font-size: 0.92rem; }
.intro-head p { font-size: 0.78rem; margin-top: 4px; line-height: 1.55; max-width: 680px; }
.intro-mode { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
.intro-tag {
  display: inline-flex;
  align-items: center;
  padding: 5px 11px;
  border-radius: 999px;
  background: color-mix(in oklch, var(--color-accent), transparent 86%);
  color: var(--color-accent);
  font-size: 0.76rem;
  font-weight: 700;
  white-space: nowrap;
}
.intro-tag.custom { background: color-mix(in oklch, #2563eb, transparent 86%); color: #2563eb; }
.intro-file { font-size: 0.78rem; max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.intro-tip { font-size: 0.74rem; margin-top: 10px; }
</style>

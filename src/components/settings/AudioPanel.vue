<script setup lang="ts">
import { computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useAudio } from '@/composables/useAudio'
import { useToast } from '@/composables/useToast'

const settingsStore = useSettingsStore()
const audio = useAudio()
const toast = useToast()
const hasMp3 = computed(() => !!settingsStore.settings.customAudioKey)

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    await audio.uploadMp3(file)
    toast.push('MP3 配音已上传并在抽奖时播放')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '上传失败')
  }
}

async function removeMp3() {
  await audio.clearMp3()
  toast.push('已移除自定义配音，恢复默认合成音效')
}
</script>

<template>
  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>MP3 配音</h2>
        <p class="muted">可上传 mp3 作为抽奖背景配音；未上传时使用内置合成音效</p>
      </div>
      <div class="switch-wrap">
        <span class="muted">{{ settingsStore.settings.audioEnabled ? '开' : '关' }}</span>
        <label class="pretty-switch">
          <input
            type="checkbox"
            :checked="settingsStore.settings.audioEnabled"
            @change="settingsStore.update({ audioEnabled: ($event.target as HTMLInputElement).checked })"
          />
          <span class="track"></span>
        </label>
      </div>
    </div>

    <div class="row">
      <label class="btn btn-primary">
        🎵 {{ hasMp3 ? '更换 MP3' : '上传 MP3 配音' }}
        <input type="file" accept=".mp3,audio/mpeg" hidden @change="onFile" />
      </label>
      <button v-if="hasMp3" class="btn btn-danger" @click="removeMp3">移除配音</button>
      <span class="muted" style="font-size: 0.8rem">支持 mp3，最大 5MB；首次播放需点击页面以通过浏览器自动播放策略</span>
    </div>
  </section>
</template>

<style scoped>
.switch-wrap { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; font-weight: 700; }
</style>

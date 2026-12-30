<script setup lang="ts">
import { reactive } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { useAudio, type AudioKind } from '@/composables/useAudio'

const settingsStore = useSettingsStore()
const audio = useAudio()
const toast = useToast()
const customFlags = reactive<Record<AudioKind, boolean>>({
  scrollTick: !!localStorage.getItem('luckydraw:audio:scrollTick'),
  winChime: !!localStorage.getItem('luckydraw:audio:winChime'),
  bgm: !!localStorage.getItem('luckydraw:audio:bgm'),
})

const KINDS: Array<{ id: AudioKind; label: string; volumeKey: 'effectVolume' | 'bgmVolume' }> = [
  { id: 'scrollTick', label: '🎞️ 滚动音', volumeKey: 'effectVolume' },
  { id: 'winChime', label: '🏆 中奖音', volumeKey: 'effectVolume' },
  { id: 'bgm', label: '🎵 背景音乐', volumeKey: 'bgmVolume' },
]

async function upload(kind: AudioKind, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    await audio.uploadCustom(kind, file)
    customFlags[kind] = true
    toast.push('自定义音频已保存（IndexedDB）')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '音频上传失败')
  }
}
</script>

<template>
  <section class="card">
    <div class="row between" style="margin-bottom: 8px">
      <h2 class="card-title" style="margin: 0">🎵 音效与音乐</h2>
      <label class="row" style="font-size: 0.85rem">
        <input
          type="checkbox"
          :checked="settingsStore.settings.musicEnabled"
          @change="settingsStore.update({ musicEnabled: ($event.target as HTMLInputElement).checked })"
        />
        总开关
      </label>
    </div>
    <p class="muted" style="font-size: 0.78rem; margin-bottom: 14px">
      默认音效由 Web Audio 程序合成（CC0 / 无版权风险）。浏览器自动播放策略要求首次播放必须由用户点击触发。
    </p>

    <div v-for="k in KINDS" :key="k.id" class="audio-row">
      <label class="row" style="min-width: 130px">
        <input
          type="checkbox"
          :checked="audio.enabled(k.id)"
          @change="audio.setKindEnabled(k.id, ($event.target as HTMLInputElement).checked)"
        />
        {{ k.label }}
      </label>
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        :value="settingsStore.settings[k.volumeKey]"
        @input="settingsStore.update({ [k.volumeKey]: Number(($event.target as HTMLInputElement).value) })"
      />
      <span class="muted" style="width: 36px; font-size: 0.78rem">
        {{ Math.round(settingsStore.settings[k.volumeKey] * 100) }}%
      </span>
      <label class="btn" style="padding: 5px 10px; font-size: 0.75rem">
        {{ customFlags[k.id] ? '替换' : '上传' }}
        <input type="file" accept=".mp3,.wav,.m4a,audio/*" hidden @change="upload(k.id, $event)" />
      </label>
      <button v-if="customFlags[k.id]" class="btn" style="padding: 5px 10px; font-size: 0.75rem" @click="audio.clearCustom(k.id); customFlags[k.id] = false">
        还原
      </button>
    </div>
    <div class="row" style="margin-top: 12px">
      <button class="btn" @click="audio.playWin()">🔊 试听中奖音</button>
      <button class="btn" @click="audio.startBgm()">▶ 播放背景音乐</button>
      <button class="btn" @click="audio.stopBgm()">■ 停止背景音乐</button>
    </div>
  </section>
</template>

<style scoped>
.audio-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 8px 0; border-bottom: 1px solid var(--color-border); }
.audio-row input[type='range'] { flex: 1; min-width: 90px; accent-color: var(--color-accent); }
</style>

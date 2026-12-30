<script setup lang="ts">
import { ref } from 'vue'
import { useToast } from '@/composables/useToast'
import { exportConfigJson, exportWinnersCsv, importConfigJson } from '@/utils/io'
import { useDrawStore } from '@/stores/draw'

const toast = useToast()
const drawStore = useDrawStore()
const importError = ref('')

function runExportCsv() {
  exportWinnersCsv()
  toast.push('中奖名单 CSV 已导出（含 BOM，Excel 打开不乱码）')
}
function runExportJson() {
  exportConfigJson()
  toast.push('配置 JSON 备份已导出')
}
async function onConfigFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (drawStore.isDrawing) {
    toast.error('抽奖进行中，禁止导入配置')
    return
  }
  importError.value = ''
  try {
    importConfigJson(await file.text())
    toast.push('配置导入成功，已按 Schema 校验')
  } catch (error) {
    importError.value = error instanceof Error ? error.message : String(error)
    toast.error(importError.value)
  }
}
</script>

<template>
  <section class="card">
    <h2 class="card-title">📤 导入与导出</h2>
    <div class="row">
      <button class="btn" @click="runExportCsv">📄 导出中奖名单 CSV</button>
      <button class="btn" @click="runExportJson">💾 导出配置 JSON</button>
      <label class="btn">
        📥 导入配置 JSON
        <input type="file" accept=".json,application/json" hidden @change="onConfigFile" />
      </label>
    </div>
    <p v-if="importError" class="error-text">{{ importError }}</p>
    <p class="muted" style="font-size: 0.78rem; margin-top: 10px">
      CSV 导出带 UTF-8 BOM；导入 JSON 前统一经 Zod Schema 校验，配置备份不含历史与媒体文件。
    </p>
  </section>
</template>

<style scoped>
.error-text { color: var(--color-danger); margin-top: 10px; font-size: 0.82rem; }
</style>

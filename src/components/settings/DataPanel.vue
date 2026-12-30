<script setup lang="ts">
import { ref } from 'vue'
import { clearAllData } from '@/composables/useDataReset'
import { exportConfigJson, exportWinnersCsv, exportWinnersXlsx, importConfigJson } from '@/utils/io'
import { useToast } from '@/composables/useToast'
import ModalDialog from '@/components/common/ModalDialog.vue'

const toast = useToast()
const confirmOpen = ref(false)
const word = ref('')
const busy = ref(false)

async function clear() {
  busy.value = true
  try {
    await clearAllData()
    confirmOpen.value = false
    word.value = ''
    toast.push('已清除全部本地数据', 'info', 6000)
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '清除失败')
  } finally {
    busy.value = false
  }
}

async function onConfigFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    importConfigJson(await file.text())
    toast.push('配置已导入')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '导入失败')
  }
}
</script>

<template>
  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>6. 结果与数据</h2>
        <p class="muted">导出中奖名单电子表格、备份配置，或清除全部本地数据</p>
      </div>
    </div>

    <div class="row">
      <button class="btn btn-primary" @click="exportWinnersXlsx(); toast.push('中奖名单 Excel 已导出')">
        📊 导出中奖名单 Excel
      </button>
      <button class="btn" @click="exportWinnersCsv(); toast.push('中奖名单 CSV 已导出')">📄 导出 CSV</button>
      <button class="btn" @click="exportConfigJson(); toast.push('配置备份已导出')">💾 备份配置 JSON</button>
      <label class="btn">📥 导入配置 JSON <input type="file" accept=".json" hidden @change="onConfigFile" /></label>
    </div>

    <div class="danger-zone">
      <div>
        <strong>清除全部本地数据</strong>
        <p class="muted">删除名单、奖项、中奖历史与上传的图片 / MP3，不可恢复；不会影响同域其他网站数据。</p>
      </div>
      <button class="btn btn-danger" @click="confirmOpen = true">清除全部数据</button>
    </div>

    <ModalDialog :open="confirmOpen" title="确认清除全部数据" width="440px" @close="confirmOpen = false">
      <p>此操作不可恢复。请输入 <strong>清除</strong> 以继续：</p>
      <input v-model="word" class="input" placeholder="清除" />
      <template #footer>
        <button class="btn" @click="exportConfigJson()">先备份配置</button>
        <button class="btn" @click="confirmOpen = false">取消</button>
        <button class="btn btn-danger" :disabled="word.trim() !== '清除' || busy" @click="clear">
          {{ busy ? '清除中…' : '确认清除' }}
        </button>
      </template>
    </ModalDialog>
  </section>
</template>

<style scoped>
.danger-zone {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 18px;
  padding: 14px;
  border: 1px solid color-mix(in oklch, var(--color-danger), transparent 60%);
  border-radius: 10px;
}
.danger-zone p { font-size: 0.78rem; margin-top: 2px; }
</style>

<script setup lang="ts">
import { ref } from 'vue'
import { clearAllData } from '@/composables/useDataReset'
import { exportConfigJson, exportWinnersCsv, exportWinnersXlsx, importConfigJson } from '@/utils/io'
import { useToast } from '@/composables/useToast'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { useDrawStore } from '@/stores/draw'
import ModalDialog from '@/components/common/ModalDialog.vue'

const toast = useToast()
const historyStore = useDrawHistoryStore()
const drawStore = useDrawStore()
const confirmOpen = ref(false)
const clearHistoryOpen = ref(false)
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

function clearDrawHistory() {
  if (drawStore.isDrawing) return
  drawStore.clearRun()
  historyStore.clear()
  clearHistoryOpen.value = false
  toast.push('已清空已抽记录与占用名额，全部人员名单保持不变')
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
        <h2>结果与数据</h2>
        <p class="muted">导出中奖名单电子表格、备份配置，或管理已抽记录与本地数据</p>
      </div>
    </div>

    <div class="row">
      <button class="btn btn-primary" @click="exportWinnersXlsx(); toast.push('中奖名单 Excel 已导出')">📊 导出中奖名单 Excel</button>
      <button class="btn" @click="exportWinnersCsv(); toast.push('中奖名单 CSV 已导出')">📄 导出 CSV</button>
      <button class="btn" @click="exportConfigJson(); toast.push('配置备份已导出')">💾 备份配置 JSON</button>
      <label class="btn">📥 导入配置 JSON <input type="file" accept=".json" hidden @change="onConfigFile" /></label>
    </div>

    <div class="rehearsal-zone">
      <div>
        <strong>清空已抽记录（保留全部名单）</strong>
        <p class="muted">
          开启「每人最多中奖一次」时，历史抽中的人不会再被抽中。彩排试抽后、正式开抽前点这里一键清零名额（不影响转盘数据）。
        </p>
      </div>
      <button
        class="btn"
        :disabled="drawStore.isDrawing || historyStore.items.length === 0"
        @click="clearHistoryOpen = true"
      >
        清空已抽记录
      </button>
    </div>

    <div class="danger-zone">
      <div>
        <strong>清除全部本地数据</strong>
        <p class="muted">删除名单抽奖、转盘配置与记录、上传的图片 / MP3，不可恢复；不会影响同域其他网站数据。</p>
      </div>
      <button class="btn btn-danger" :disabled="drawStore.isDrawing" @click="confirmOpen = true">清除全部数据</button>
    </div>

    <ModalDialog :open="clearHistoryOpen" title="清空彩排已抽记录" width="440px" @close="clearHistoryOpen = false">
      <p>将删除名单抽奖的 <strong>{{ historyStore.items.length }}</strong> 条中奖记录，释放「每人最多中奖一次」的名额；人员名单、奖项和转盘数据全部保留。确定继续吗？</p>
      <template #footer>
        <button class="btn" @click="clearHistoryOpen = false">取消</button>
        <button class="btn btn-primary" @click="clearDrawHistory">确认清空已抽记录</button>
      </template>
    </ModalDialog>

    <ModalDialog :open="confirmOpen" title="确认清除全部数据" width="440px" @close="confirmOpen = false">
      <p>此操作不可恢复。请输入 <strong class="danger-word">清除</strong> 以继续：</p>
      <input v-model="word" class="input confirm-input" placeholder="请输入：清除" />
      <template #footer>
        <button class="btn" @click="exportConfigJson(); toast.push('已先备份配置 JSON')">先备份配置</button>
        <button class="btn" @click="confirmOpen = false">取消</button>
        <button class="btn btn-danger" :disabled="word.trim() !== '清除' || busy" @click="clear">
          {{ busy ? '清除中…' : '确认清除' }}
        </button>
      </template>
    </ModalDialog>
  </section>
</template>

<style scoped>
.rehearsal-zone, .danger-zone {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 16px;
  padding: 15px 18px;
  border-radius: 14px;
}
.rehearsal-zone { border: 1px solid #dbeafe; background: #f8fbff; }
.danger-zone { border: 1px solid color-mix(in oklch, var(--color-danger), transparent 72%); background: #fffafa; }
.rehearsal-zone p, .danger-zone p { font-size: 0.8rem; margin-top: 4px; line-height: 1.55; }
.danger-word { color: #dc2626; }
.confirm-input { margin-top: 12px; }
</style>

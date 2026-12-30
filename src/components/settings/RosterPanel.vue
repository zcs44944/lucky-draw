<script setup lang="ts">
import { computed, ref } from 'vue'
import { useParticipantStore } from '@/stores/participant'
import { useDrawStore } from '@/stores/draw'
import { useToast } from '@/composables/useToast'
import { parseRosterFile } from '@/utils/excel'
import type { CsvPreview } from '@/utils/csv'
import ModalDialog from '@/components/common/ModalDialog.vue'

const store = useParticipantStore()
const drawStore = useDrawStore()
const toast = useToast()

const name = ref('')
const department = ref('')
const pasteText = ref('')
const keyword = ref('')
const locked = computed(() => drawStore.isDrawing)

const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return store.items
  return store.items.filter(
    (p) => p.name.toLowerCase().includes(q) || (p.department ?? '').toLowerCase().includes(q),
  )
})

function addOne() {
  if (!name.value.trim()) return
  if (!store.add({ name: name.value, department: department.value })) {
    toast.error('该姓名已存在')
    return
  }
  name.value = ''
  department.value = ''
}

function addPaste() {
  const count = store.addBatch(pasteText.value)
  if (count === 0) return toast.error('未识别到新姓名')
  pasteText.value = ''
  toast.push(`已新增 ${count} 人`)
}

const previewOpen = ref(false)
const preview = ref<CsvPreview | null>(null)
const fileName = ref('')

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    preview.value = parseRosterFile(await file.arrayBuffer(), file.name)
    fileName.value = file.name
    previewOpen.value = true
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '文件解析失败')
  }
}

function confirmFile() {
  if (!preview.value) return
  let added = 0
  for (const row of preview.value.rows) if (store.add(row)) added++
  previewOpen.value = false
  preview.value = null
  toast.push(`导入完成，新增 ${added} 人`)
}

const clearConfirmOpen = ref(false)
function clearAll() {
  clearConfirmOpen.value = true
}
function confirmClear() {
  store.clear()
  clearConfirmOpen.value = false
  toast.push('已清空名单')
}
</script>

<template>
  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>1. 人员名单</h2>
        <p class="muted">共 {{ store.items.length }} 人 · 支持手动输入、粘贴分隔名单、CSV / Excel 导入</p>
      </div>
      <button class="btn btn-danger" :disabled="locked || store.items.length === 0" @click="clearAll">清空名单</button>
    </div>

    <div class="row">
      <input v-model="name" class="input" style="max-width: 180px" placeholder="姓名" @keyup.enter="addOne" />
      <input v-model="department" class="input" style="max-width: 180px" placeholder="部门（选填）" @keyup.enter="addOne" />
      <button class="btn btn-primary" :disabled="locked" @click="addOne">＋ 添加一人</button>
    </div>

    <div class="field" style="margin-top: 14px">
      <span>批量粘贴（换行、逗号、顿号、空格均可自动识别并去重）</span>
      <textarea v-model="pasteText" class="textarea" rows="3" placeholder="张三，李四、王五&#10;赵六 钱七" />
      <div class="row" style="margin-top: 8px">
        <button class="btn" :disabled="locked" @click="addPaste">添加粘贴名单</button>
        <label class="btn" :class="{ disabled: locked }">
          📄 导入 CSV / Excel
          <input type="file" accept=".csv,.xlsx,.xls" hidden :disabled="locked" @change="onFile" />
        </label>
      </div>
    </div>

    <div class="row between" style="margin-top: 18px">
      <input v-model="keyword" class="input" style="max-width: 240px" placeholder="搜索姓名 / 部门" />
      <span class="muted" style="font-size: 0.8rem">显示 {{ filtered.length }} / {{ store.items.length }}</span>
    </div>
    <div class="roster-list">
      <div v-for="p in filtered.slice(0, 200)" :key="p.id" class="roster-row">
        <span><strong>{{ p.name }}</strong> <small v-if="p.department" class="muted">{{ p.department }}</small></span>
        <button class="btn" style="padding: 3px 9px" :disabled="locked" @click="store.remove(p.id)">删除</button>
      </div>
      <p v-if="filtered.length === 0" class="muted" style="padding: 12px">暂无人员</p>
      <p v-if="filtered.length > 200" class="muted" style="padding: 8px">仅展示前 200 人，搜索可定位其他人</p>
    </div>

    <ModalDialog :open="clearConfirmOpen" title="清空全部人员名单" width="420px" @close="clearConfirmOpen = false">
      <p>确定删除当前全部 <strong>{{ store.items.length }}</strong> 位参与者吗？奖项与其他配置不受影响。</p>
      <template #footer>
        <button class="btn" @click="clearConfirmOpen = false">取消</button>
        <button class="btn btn-danger" @click="confirmClear">确认清空</button>
      </template>
    </ModalDialog>

    <ModalDialog :open="previewOpen" :title="`导入预览 · ${fileName}`" width="620px" @close="previewOpen = false">
      <template v-if="preview">
        <p>识别到 <strong>{{ preview.rows.length }}</strong> 人</p>
        <p v-if="preview.ignoredHeaders.length" class="muted" style="font-size: 0.8rem">
          忽略列：{{ preview.ignoredHeaders.join('、') }}
        </p>
        <div v-if="preview.warnings.length" class="warn-box">
          <div v-for="(w, i) in preview.warnings.slice(0, 6)" :key="i">⚠️ {{ w }}</div>
        </div>
        <div class="preview-list">
          <span v-for="(r, i) in preview.rows.slice(0, 40)" :key="i" class="preview-chip">
            {{ r.name }}<small v-if="r.department"> · {{ r.department }}</small>
          </span>
        </div>
        <p v-if="preview.rows.length > 40" class="muted" style="font-size: 0.8rem">…仅预览前 40 人</p>
      </template>
      <template #footer>
        <button class="btn" @click="previewOpen = false">取消</button>
        <button class="btn btn-primary" @click="confirmFile">确认导入</button>
      </template>
    </ModalDialog>
  </section>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: 6px; font-size: 0.82rem; color: var(--color-text-muted); }
.roster-list {
  margin-top: 10px;
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid var(--color-border);
  border-radius: 10px;
}
.roster-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 12px;
  border-bottom: 1px solid var(--color-border);
  font-size: 0.88rem;
}
.roster-row:last-child { border-bottom: 0; }
.btn.disabled { opacity: 0.5; pointer-events: none; }
.warn-box { padding: 8px 10px; margin: 8px 0; border-radius: 8px; background: color-mix(in oklch, var(--color-danger), transparent 88%); color: var(--color-danger); font-size: 0.8rem; }
.preview-list { display: flex; flex-wrap: wrap; gap: 6px; max-height: 220px; overflow: auto; margin-top: 10px; }
.preview-chip { padding: 3px 9px; border-radius: 6px; background: var(--color-surface-2); font-size: 0.8rem; }
</style>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useParticipantStore } from '@/stores/participant'
import { useDrawStore } from '@/stores/draw'
import { useToast } from '@/composables/useToast'
import { parseRosterFile } from '@/utils/excel'
import { downloadRosterTemplate } from '@/utils/io'
import type { CsvPreview } from '@/utils/csv'
import type { Participant } from '@/types'
import ModalDialog from '@/components/common/ModalDialog.vue'

const store = useParticipantStore()
const drawStore = useDrawStore()
const toast = useToast()

const name = ref('')
const department = ref('')
const employeeId = ref('')
const pasteText = ref('')
const keyword = ref('')
const locked = computed(() => drawStore.isDrawing)

const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return store.items
  return store.items.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      (p.department ?? '').toLowerCase().includes(q) ||
      (p.employeeId ?? '').toLowerCase().includes(q),
  )
})

function addOne() {
  if (!name.value.trim()) return
  if (!store.add({ name: name.value, department: department.value, employeeId: employeeId.value })) {
    toast.error('该姓名已存在')
    return
  }
  name.value = ''
  department.value = ''
  employeeId.value = ''
}

const editOpen = ref(false)
const editPersonId = ref('')
const editName = ref('')
const editDepartment = ref('')
const editEmployeeId = ref('')

function openEdit(p: Participant) {
  editPersonId.value = p.id
  editName.value = p.name
  editDepartment.value = p.department ?? ''
  editEmployeeId.value = p.employeeId ?? ''
  editOpen.value = true
}

function saveEdit() {
  if (locked.value) return
  try {
    const changed = store.update(editPersonId.value, {
      name: editName.value,
      department: editDepartment.value,
      employeeId: editEmployeeId.value,
    })
    if (!changed) {
      toast.error('该人员已不存在')
    } else {
      toast.push('人员信息已更新')
    }
    editOpen.value = false
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '保存失败')
  }
}

const PASTE_EXAMPLE = [
  '张三\t研发部\tRD001',
  '李四\t市场部\tMK001',
  '王五\t销售部\tSL001',
  '赵六\t人力资源部\tHR001',
  '钱七\t财务部\tFI001',
].join('\n')

function fillPasteExample() {
  pasteText.value = PASTE_EXAMPLE
}

function addPaste() {
  const { added, updated } = store.addBatch(pasteText.value)
  if (added === 0 && updated === 0) return toast.error('未识别到新姓名')
  pasteText.value = ''
  const parts = [`已新增 ${added} 人`]
  if (updated > 0) parts.push(`补全 ${updated} 人信息`)
  toast.push(parts.join('，'))
}

function downloadTemplate() {
  downloadRosterTemplate()
  toast.push('人员名单导入模板已下载，填写后点「导入 CSV / Excel」即可')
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

</script>

<template>
  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>1. 人员名单</h2>
        <p class="muted">
          共 {{ store.items.length }} 人 · 支持手动输入（姓名 / 部门 / 工号）、粘贴分隔名单、CSV / Excel 导入（批量清空请前往「结果与数据」）
        </p>
      </div>
    </div>

    <div class="row">
      <input v-model="name" class="input" style="max-width: 160px" placeholder="姓名" @keyup.enter="addOne" />
      <input v-model="department" class="input" style="max-width: 160px" placeholder="部门（选填）" @keyup.enter="addOne" />
      <input v-model="employeeId" class="input" style="max-width: 150px" placeholder="工号（选填）" @keyup.enter="addOne" />
      <button class="btn btn-primary" :disabled="locked" @click="addOne">＋ 添加一人</button>
    </div>

    <div class="field" style="margin-top: 14px">
      <span>批量粘贴（每行一人，支持从 Excel / 表格直接复制的「姓名 ⇥ 部门 ⇥ 工号」多列格式，也支持逗号分隔的纯姓名，自动去重）</span>
      <textarea
        v-model="pasteText"
        class="textarea"
        rows="4"
        placeholder="张三&#9;研发部&#9;RD001&#10;李四&#9;市场部&#9;MK001&#10;王五&#9;销售部&#9;SL001"
      />
      <div class="row" style="margin-top: 8px">
        <button class="btn btn-primary" :disabled="locked" @click="addPaste">添加粘贴名单</button>
        <label class="btn" :class="{ disabled: locked }">
          📄 导入 CSV / Excel
          <input type="file" accept=".csv,.xlsx,.xls" hidden :disabled="locked" @change="onFile" />
        </label>
        <button class="btn" :disabled="locked" @click="fillPasteExample">填入示例</button>
        <button class="btn" @click="downloadTemplate">📥 下载导入模板</button>
      </div>
      <p class="paste-hint muted">
        示例格式：姓名、部门、工号之间用 Tab（表格复制默认就是 Tab）或逗号分隔；
        表格文件支持表头：
        <code>姓名 / 部门 / 工号</code>（也兼容 <code>name / department / employeeId</code>），列顺序不限。
      </p>
    </div>

    <div class="row between" style="margin-top: 18px">
      <input v-model="keyword" class="input" style="max-width: 260px" placeholder="搜索姓名 / 部门 / 工号" />
      <span class="muted" style="font-size: 0.8rem">显示 {{ filtered.length }} / {{ store.items.length }}</span>
    </div>
    <div class="roster-list">
      <div v-for="p in filtered.slice(0, 200)" :key="p.id" class="roster-row">
        <span class="roster-main">
          <strong>{{ p.name }}</strong>
          <small v-if="p.department" class="roster-tag dept">{{ p.department }}</small>
          <small v-if="p.employeeId" class="roster-tag id">工号 {{ p.employeeId }}</small>
        </span>
        <span class="roster-actions">
          <button class="btn" style="padding: 3px 9px" :disabled="locked" @click="openEdit(p)">编辑</button>
          <button class="btn" style="padding: 3px 9px" :disabled="locked" @click="store.remove(p.id)">删除</button>
        </span>
      </div>
      <p v-if="filtered.length === 0" class="muted" style="padding: 12px">暂无人员</p>
      <p v-if="filtered.length > 200" class="muted" style="padding: 8px">仅展示前 200 人，搜索可定位其他人</p>
    </div>

    <ModalDialog :open="editOpen" title="编辑人员信息" width="440px" @close="editOpen = false">
      <div class="edit-form">
        <label class="field">
          <span>姓名</span>
          <input v-model="editName" class="input" maxlength="40" placeholder="姓名" @keyup.enter="saveEdit" />
        </label>
        <label class="field">
          <span>部门（选填）</span>
          <input v-model="editDepartment" class="input" maxlength="60" placeholder="如：研发部" @keyup.enter="saveEdit" />
        </label>
        <label class="field">
          <span>工号（选填，会显示在大屏特写、席位卡与导出名单中）</span>
          <input v-model="editEmployeeId" class="input" maxlength="40" placeholder="如：E1001" @keyup.enter="saveEdit" />
        </label>
      </div>
      <template #footer>
        <button class="btn" @click="editOpen = false">取消</button>
        <button class="btn btn-primary" :disabled="locked" @click="saveEdit">保存修改</button>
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
            {{ r.name }}<small v-if="r.department"> · {{ r.department }}</small><small v-if="r.employeeId"> · 工号 {{ r.employeeId }}</small>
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
  gap: 12px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--color-border);
  font-size: 0.88rem;
}
.roster-main { display: inline-flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
.roster-tag {
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 0.72rem;
  line-height: 1.6;
}
.roster-tag.dept { background: #f1f5f9; color: #475569; }
.roster-tag.id {
  background: #eff6ff;
  color: #1d4ed8;
  font-family: var(--font-code);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}
.roster-actions { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
.paste-hint { font-size: 0.78rem; line-height: 1.65; margin-top: 2px; }
.paste-hint code {
  padding: 1px 6px;
  border-radius: 5px;
  background: #eef3fb;
  color: #1d4ed8;
  font-size: 0.74rem;
}
.edit-form { display: flex; flex-direction: column; gap: 14px; }
.roster-row:last-child { border-bottom: 0; }
.btn.disabled { opacity: 0.5; pointer-events: none; }
.warn-box { padding: 8px 10px; margin: 8px 0; border-radius: 8px; background: color-mix(in oklch, var(--color-danger), transparent 88%); color: var(--color-danger); font-size: 0.8rem; }
.preview-list { display: flex; flex-wrap: wrap; gap: 6px; max-height: 220px; overflow: auto; margin-top: 10px; }
.preview-chip { padding: 3px 9px; border-radius: 6px; background: var(--color-surface-2); font-size: 0.8rem; }
</style>

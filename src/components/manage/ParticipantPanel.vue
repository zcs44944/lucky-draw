<script setup lang="ts">
import { computed, ref } from 'vue'
import { useParticipantStore } from '@/stores/participant'
import { useDrawStore } from '@/stores/draw'
import { useToast } from '@/composables/useToast'
import { decodeCsvBuffer, parseParticipantsCsv, type CsvPreview } from '@/utils/csv'
import ModalDialog from '@/components/common/ModalDialog.vue'

const store = useParticipantStore()
const drawStore = useDrawStore()
const toast = useToast()

const singleName = ref('')
const singleDepartment = ref('')
const singleEmployeeId = ref('')
const singleWeight = ref<number | undefined>(undefined)
const batchText = ref('')
const keyword = ref('')
const selected = ref<Set<string>>(new Set())
const locked = computed(() => drawStore.isDrawing)

const ITEM_HEIGHT = 46
const VIEWPORT_HEIGHT = 340
const scrollTop = ref(0)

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
const visibleStart = computed(() => Math.max(0, Math.floor(scrollTop.value / ITEM_HEIGHT) - 2))
const visibleEnd = computed(() =>
  Math.min(filtered.value.length, visibleStart.value + Math.ceil(VIEWPORT_HEIGHT / ITEM_HEIGHT) + 6),
)
const visibleItems = computed(() => filtered.value.slice(visibleStart.value, visibleEnd.value))

function guard(): boolean {
  if (locked.value) {
    toast.error('抽奖进行中，禁止修改名单（状态锁由 drawStore.isDrawing 控制）')
    return false
  }
  return true
}

function addSingle() {
  if (!guard()) return
  const added = store.add({
    name: singleName.value,
    department: singleDepartment.value,
    employeeId: singleEmployeeId.value,
    weight: singleWeight.value,
  })
  if (!added) {
    toast.error('姓名为空或已存在，未添加')
    return
  }
  singleName.value = ''
  singleDepartment.value = ''
  singleEmployeeId.value = ''
  singleWeight.value = undefined
}

function addBatch() {
  if (!guard()) return
  const count = store.addBatch(batchText.value)
  batchText.value = ''
  toast.push(`批量导入完成，新增 ${count} 人`)
}

function toggleSelect(id: string) {
  const next = new Set(selected.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  selected.value = next
}

function deleteSelected() {
  if (!guard() || selected.value.size === 0) return
  store.removeMany([...selected.value])
  selected.value = new Set()
  toast.push('已删除选中人员')
}

function clearAll() {
  if (!guard()) return
  if (!window.confirm('确定清空全部参与者名单吗？此操作不可撤销。')) return
  store.clear()
  selected.value = new Set()
  toast.push('已清空参与者名单')
}

// CSV 导入预览
const csvOpen = ref(false)
const csvPreview = ref<CsvPreview | null>(null)
const csvFileName = ref('')

async function onCsvFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !guard()) return
  try {
    const buffer = await file.arrayBuffer()
    const text = decodeCsvBuffer(buffer)
    csvPreview.value = parseParticipantsCsv(text)
    csvFileName.value = file.name
    csvOpen.value = true
  } catch (error) {
    toast.error(error instanceof Error ? error.message : 'CSV 解析失败')
  }
}

function confirmCsvImport() {
  if (!guard() || !csvPreview.value) return
  let added = 0
  for (const row of csvPreview.value.rows) {
    if (store.add(row)) added++
  }
  csvOpen.value = false
  csvPreview.value = null
  toast.push(`CSV 导入完成，新增 ${added} 人`)
}
</script>

<template>
  <section class="card">
    <div class="row between" style="margin-bottom: 14px">
      <h2 class="card-title" style="margin: 0">👥 参与者管理</h2>
      <span class="badge">{{ store.items.length }} 人</span>
    </div>
    <div v-if="locked" class="lock-banner">🔒 抽奖进行中，名单已锁定；请勿刷新页面</div>

    <div class="add-form">
      <div class="field"><span>姓名 *</span><input v-model="singleName" class="input" placeholder="如：张三" @keyup.enter="addSingle" /></div>
      <div class="field"><span>部门</span><input v-model="singleDepartment" class="input" placeholder="选填" @keyup.enter="addSingle" /></div>
      <div class="field"><span>工号</span><input v-model="singleEmployeeId" class="input" placeholder="选填" @keyup.enter="addSingle" /></div>
      <div class="field"><span>权重</span><input v-model.number="singleWeight" class="input" type="number" min="0" step="0.5" placeholder="默认 1" /></div>
      <button class="btn btn-primary" :disabled="locked" @click="addSingle">＋ 添加</button>
    </div>

    <div class="field" style="margin-top: 12px">
      <span>批量粘贴（换行 / 逗号 / 顿号分隔，自动去重）</span>
      <textarea v-model="batchText" class="textarea" rows="3" placeholder="张三，李四、王五&#10;赵六" />
      <div class="row" style="margin-top: 8px">
        <button class="btn" :disabled="locked" @click="addBatch">批量添加</button>
        <label class="btn" :class="{ disabled: locked }">
          📄 导入 CSV
          <input type="file" accept=".csv,text/csv" hidden :disabled="locked" @change="onCsvFile" />
        </label>
      </div>
    </div>

    <div class="row between" style="margin-top: 18px; margin-bottom: 10px">
      <input v-model="keyword" class="input search" placeholder="🔍 搜索姓名 / 部门 / 工号" />
      <div class="row">
        <button class="btn btn-danger" :disabled="locked || selected.size === 0" @click="deleteSelected">
          删除选中 ({{ selected.size }})
        </button>
        <button class="btn btn-danger" :disabled="locked || store.items.length === 0" @click="clearAll">清空</button>
      </div>
    </div>

    <div class="virtual-list" @scroll="(e) => (scrollTop = (e.target as HTMLElement).scrollTop)">
      <div :style="{ height: `${visibleStart * ITEM_HEIGHT}px` }" />
      <div
        v-for="person in visibleItems"
        :key="person.id"
        class="person-row"
        :style="{ height: `${ITEM_HEIGHT}px` }"
      >
        <label class="row" style="flex: 1; min-width: 0">
          <input type="checkbox" :checked="selected.has(person.id)" @change="toggleSelect(person.id)" />
          <strong>{{ person.name }}</strong>
          <span v-if="person.department" class="muted">{{ person.department }}</span>
          <span v-if="person.employeeId" class="muted">#{{ person.employeeId }}</span>
          <span v-if="person.weight && person.weight !== 1" class="badge">权重 {{ person.weight }}</span>
        </label>
        <button class="icon-btn" :disabled="locked" title="删除" @click="store.remove(person.id)">✕</button>
      </div>
      <div :style="{ height: `${Math.max(0, filtered.length - visibleEnd) * ITEM_HEIGHT}px` }" />
      <div v-if="filtered.length === 0" class="empty">暂无人员，请在上方添加或导入 CSV</div>
    </div>
    <div class="muted" style="font-size: 0.75rem; margin-top: 6px">
      显示 {{ filtered.length }} / {{ store.items.length }} 人 · 虚拟滚动已启用
    </div>

    <ModalDialog :open="csvOpen" :title="`CSV 导入预览 · ${csvFileName}`" width="680px" @close="csvOpen = false">
      <template v-if="csvPreview">
        <div class="row" style="margin-bottom: 10px">
          <span class="badge">可导入 {{ csvPreview.rows.length }} 人</span>
          <span v-if="csvPreview.ignoredHeaders.length" class="muted">
            忽略列：{{ csvPreview.ignoredHeaders.join('、') }}
          </span>
        </div>
        <div v-if="csvPreview.warnings.length" class="warn-box">
          <div v-for="(w, i) in csvPreview.warnings.slice(0, 8)" :key="i">⚠️ {{ w }}</div>
        </div>
        <div class="preview-table">
          <table>
            <thead><tr><th>姓名</th><th>部门</th><th>工号</th><th>权重</th></tr></thead>
            <tbody>
              <tr v-for="(row, i) in csvPreview.rows.slice(0, 20)" :key="i">
                <td>{{ row.name }}</td><td>{{ row.department ?? '-' }}</td>
                <td>{{ row.employeeId ?? '-' }}</td><td>{{ row.weight ?? 1 }}</td>
              </tr>
            </tbody>
          </table>
          <p v-if="csvPreview.rows.length > 20" class="muted">…仅预览前 20 行</p>
        </div>
      </template>
      <template #footer>
        <button class="btn" @click="csvOpen = false">取消</button>
        <button class="btn btn-primary" @click="confirmCsvImport">确认导入</button>
      </template>
    </ModalDialog>
  </section>
</template>

<style scoped>
.add-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 10px;
  align-items: end;
}
.search { max-width: 260px; }
.virtual-list {
  height: 340px;
  overflow-y: auto;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 0 10px;
  background: color-mix(in oklch, var(--color-bg), transparent 25%);
  position: relative;
}
.person-row {
  display: flex;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid color-mix(in oklch, var(--color-border), transparent 50%);
  font-size: 0.86rem;
  overflow: hidden;
}
.icon-btn {
  border: 0;
  background: transparent;
  color: var(--color-text-muted);
  padding: 4px 8px;
}
.empty {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: var(--color-text-muted);
  pointer-events: none;
}
.lock-banner {
  padding: 8px 12px;
  margin-bottom: 12px;
  border-radius: 10px;
  background: color-mix(in oklch, var(--color-danger), transparent 82%);
  color: var(--color-danger);
  font-size: 0.82rem;
}
.btn.disabled { opacity: 0.5; pointer-events: none; }
.warn-box {
  padding: 10px 12px;
  margin-bottom: 10px;
  border-radius: 10px;
  background: color-mix(in oklch, var(--color-danger), transparent 86%);
  color: var(--color-danger);
  font-size: 0.8rem;
}
.preview-table { max-height: 260px; overflow: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--color-border); }
</style>

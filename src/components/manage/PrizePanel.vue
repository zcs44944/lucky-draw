<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePrizeStore } from '@/stores/prize'
import { useDrawStore } from '@/stores/draw'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { useToast } from '@/composables/useToast'
import ModalDialog from '@/components/common/ModalDialog.vue'

const store = usePrizeStore()
const drawStore = useDrawStore()
const historyStore = useDrawHistoryStore()
const toast = useToast()
const locked = computed(() => drawStore.isDrawing)

const editingId = ref<string | null>(null)
const form = ref({ name: '', description: '', count: 1, noRepeat: false })
const confirmDeleteId = ref<string | null>(null)
const dragFrom = ref<string | null>(null)

function statusOf(prizeId: string): '未抽取' | '抽取中' | '已完成' {
  if (locked.value && drawStore.currentResult?.prizeId) return '抽取中'
  return historyStore.items.some((e) => e.prizeId === prizeId) ? '已完成' : '未抽取'
}

function openCreate() {
  form.value = { name: '', description: '', count: 1, noRepeat: false }
  editingId.value = 'new'
}

function openEdit(id: string) {
  const p = store.items.find((x) => x.id === id)
  if (!p) return
  form.value = { name: p.name, description: p.description, count: p.count, noRepeat: p.noRepeat }
  editingId.value = id
}

function save() {
  if (locked.value) return
  if (!form.value.name.trim()) return toast.error('请填写奖项名称')
  if (form.value.count <= 0) return toast.error('抽取数量必须大于 0')
  if (editingId.value === 'new') {
    store.add({ ...form.value })
    toast.push('已新增奖项')
  } else if (editingId.value) {
    store.update(editingId.value, { ...form.value })
    toast.push('已更新奖项')
  }
  editingId.value = null
}

function onDragStart(id: string) {
  if (locked.value) return
  dragFrom.value = id
}
function onDrop(toId: string) {
  if (locked.value || !dragFrom.value) return
  store.reorder(dragFrom.value, toId)
  dragFrom.value = null
}
</script>

<template>
  <section class="card">
    <div class="row between" style="margin-bottom: 14px">
      <h2 class="card-title" style="margin: 0">🏆 奖项编排</h2>
      <button class="btn btn-primary" :disabled="locked" @click="openCreate">＋ 新增奖项</button>
    </div>
    <div v-if="locked" class="muted" style="font-size: 0.82rem; margin-bottom: 10px">
      🔒 抽奖进行中，奖项已锁定
    </div>

    <div class="prize-list">
      <div
        v-for="(prize, index) in store.sorted"
        :key="prize.id"
        class="prize-item"
        draggable="true"
        :class="{ dragging: dragFrom === prize.id }"
        @dragstart="onDragStart(prize.id)"
        @dragover.prevent
        @drop="onDrop(prize.id)"
      >
        <div class="drag-handle" title="拖拽排序">⠿</div>
        <div class="prize-main">
          <div class="row">
            <strong>{{ index + 1 }}. {{ prize.name }}</strong>
            <span class="badge">{{ prize.count }} 名</span>
            <span class="badge" :class="statusOf(prize.id) === '已完成' ? 'done' : ''">
              {{ statusOf(prize.id) }}
            </span>
          </div>
          <div class="muted" style="font-size: 0.8rem">
            {{ prize.description || '暂无奖品描述' }}
            · 单奖项不重复：{{ prize.noRepeat ? '开' : '跟随全局' }}
          </div>
        </div>
        <div class="row">
          <button class="btn" :disabled="locked" @click="openEdit(prize.id)">编辑</button>
          <button class="btn btn-danger" :disabled="locked" @click="confirmDeleteId = prize.id">删除</button>
        </div>
      </div>
      <div v-if="store.sorted.length === 0" class="muted empty">暂无奖项，点击右上角新增</div>
    </div>

    <ModalDialog :open="editingId !== null" :title="editingId === 'new' ? '新增奖项' : '编辑奖项'" @close="editingId = null">
      <div class="field"><span>奖项名称 *</span><input v-model="form.name" class="input" placeholder="如：一等奖" /></div>
      <div class="field" style="margin-top: 12px"><span>奖品描述</span><input v-model="form.description" class="input" placeholder="如：笔记本电脑" /></div>
      <div class="field" style="margin-top: 12px"><span>抽取数量 *</span><input v-model.number="form.count" class="input" type="number" min="1" /></div>
      <label class="row" style="margin-top: 14px">
        <input v-model="form.noRepeat" type="checkbox" />
        <span>单奖项「不重复中奖」（优先级高于全局）</span>
      </label>
      <template #footer>
        <button class="btn" @click="editingId = null">取消</button>
        <button class="btn btn-primary" @click="save">保存</button>
      </template>
    </ModalDialog>

    <ModalDialog :open="confirmDeleteId !== null" title="删除奖项" width="420px" @close="confirmDeleteId = null">
      <p>确定删除该奖项吗？历史记录不会受影响。</p>
      <template #footer>
        <button class="btn" @click="confirmDeleteId = null">取消</button>
        <button class="btn btn-danger" @click="store.remove(confirmDeleteId ?? ''); confirmDeleteId = null">确认删除</button>
      </template>
    </ModalDialog>
  </section>
</template>

<style scoped>
.prize-list { display: flex; flex-direction: column; gap: 10px; }
.prize-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: color-mix(in oklch, var(--color-bg), transparent 22%);
}
.prize-item.dragging { opacity: 0.5; }
.drag-handle { cursor: grab; font-size: 1.3rem; color: var(--color-text-muted); }
.prize-main { flex: 1; min-width: 0; }
.empty { text-align: center; padding: 24px; }
.badge.done { background: color-mix(in oklch, var(--color-success), transparent 82%); color: var(--color-success); }
</style>

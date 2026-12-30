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
const dragFrom = ref<string | null>(null)

const editing = ref<string | null>(null)
const form = ref({ name: '', description: '', count: 1 })

function openNew() {
  form.value = { name: '', description: '', count: 1 }
  editing.value = 'new'
}
function openEdit(id: string) {
  const p = store.items.find((x) => x.id === id)
  if (!p) return
  form.value = { name: p.name, description: p.description, count: p.count }
  editing.value = id
}
function save() {
  if (!form.value.name.trim()) return toast.error('请填写奖项名称')
  if (form.value.count < 1) return toast.error('抽取人数至少为 1')
  if (editing.value === 'new') store.add({ ...form.value })
  else if (editing.value) store.update(editing.value, { ...form.value })
  editing.value = null
  toast.push('已保存奖项')
}
function onDrop(toId: string) {
  if (locked.value || !dragFrom.value) return
  store.reorder(dragFrom.value, toId)
  dragFrom.value = null
}
</script>

<template>
  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>2. 奖项编排</h2>
        <p class="muted">按下面的排名依次抽取，可拖拽或用 ↑↓ 调整顺序</p>
      </div>
      <button class="btn btn-primary" :disabled="locked" @click="openNew">＋ 新增奖项</button>
    </div>

    <div class="prize-list">
      <div
        v-for="(p, i) in store.sorted"
        :key="p.id"
        class="prize-row"
        draggable="true"
        :class="{ dragging: dragFrom === p.id }"
        @dragstart="dragFrom = p.id"
        @dragover.prevent
        @drop="onDrop(p.id)"
      >
        <span class="drag">⠿</span>
        <span class="rank">#{{ i + 1 }}</span>
        <div class="prize-info">
          <strong>{{ p.name }}</strong>
          <span class="muted">{{ p.description || '无奖品描述' }}</span>
        </div>
        <span class="count">{{ p.count }} 名</span>
        <span v-if="historyStore.items.some((e) => e.prizeId === p.id)" class="done">已抽</span>
        <div class="row">
          <button class="btn" :disabled="locked || i === 0" title="上移" @click="store.move(p.id, -1)">↑</button>
          <button class="btn" :disabled="locked || i === store.sorted.length - 1" title="下移" @click="store.move(p.id, 1)">↓</button>
          <button class="btn" :disabled="locked" @click="openEdit(p.id)">编辑</button>
          <button class="btn btn-danger" :disabled="locked" @click="store.remove(p.id)">删除</button>
        </div>
      </div>
      <p v-if="store.sorted.length === 0" class="muted" style="padding: 12px">暂无奖项，请点击右上角新增</p>
    </div>

    <ModalDialog :open="editing !== null" :title="editing === 'new' ? '新增奖项' : '编辑奖项'" width="460px" @close="editing = null">
      <div class="field"><span>奖项名称</span><input v-model="form.name" class="input" placeholder="如：特等奖" /></div>
      <div class="field" style="margin-top: 10px"><span>奖品描述（选填）</span><input v-model="form.description" class="input" placeholder="如：笔记本电脑" /></div>
      <div class="field" style="margin-top: 10px"><span>抽取人数</span><input v-model.number="form.count" class="input" type="number" min="1" /></div>
      <template #footer>
        <button class="btn" @click="editing = null">取消</button>
        <button class="btn btn-primary" @click="save">保存</button>
      </template>
    </ModalDialog>
  </section>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: 6px; font-size: 0.82rem; color: var(--color-text-muted); }
.prize-list { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
.prize-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: var(--color-bg);
}
.prize-row.dragging { opacity: 0.5; }
.drag { cursor: grab; color: var(--color-text-muted); }
.rank { font-family: var(--font-number); font-weight: 700; color: var(--color-accent); min-width: 30px; }
.prize-info { flex: 1; display: flex; flex-direction: column; font-size: 0.86rem; }
.prize-info .muted { font-size: 0.76rem; }
.count { font-weight: 700; white-space: nowrap; }
.done { font-size: 0.72rem; padding: 2px 8px; border-radius: 999px; background: var(--color-surface-2); color: var(--color-accent); }
</style>

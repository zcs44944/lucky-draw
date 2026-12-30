<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useSnapshot, ROLLBACK_HINT } from '@/composables/useSnapshot'
import { clearAllData, type ClearResult } from '@/composables/useDataReset'
import { useToast } from '@/composables/useToast'
import { useDrawStore } from '@/stores/draw'
import { exportConfigJson } from '@/utils/io'
import ModalDialog from '@/components/common/ModalDialog.vue'

const snapshot = useSnapshot()
const toast = useToast()
const drawStore = useDrawStore()
type SnapshotItem = Awaited<ReturnType<typeof snapshot.list>>[number]
const snapshots = ref<SnapshotItem[]>([])
const snapshotName = ref('')

const step1 = ref(false)
const step2 = ref(false)
const confirmWord = ref('')
const clearing = ref(false)
const lastResult = ref<ClearResult | null>(null)

async function refresh() {
  snapshots.value = await snapshot.list().catch(() => [])
}
onMounted(() => void refresh())

async function createSnapshot() {
  try {
    await snapshot.create(snapshotName.value)
    snapshotName.value = ''
    await refresh()
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '创建快照失败')
  }
}

async function restoreSnapshot(key: string) {
  if (drawStore.isDrawing) return toast.error('抽奖进行中，禁止回滚快照')
  if (!window.confirm(`确定回滚到该快照吗？\n${ROLLBACK_HINT}`)) return
  try {
    await snapshot.restore(key)
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '回滚失败')
  }
}

async function runClear() {
  clearing.value = true
  try {
    const result = await clearAllData()
    lastResult.value = result
    step1.value = false
    step2.value = false
    confirmWord.value = ''
    await refresh()
    toast.push(
      `已清除全部本地数据 · 本地键 ${result.localStorageKeys} 项 / 资源 ${result.assets} 项 / 快照 ${result.snapshots} 份`,
      'info',
      8000,
    )
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '清除失败')
  } finally {
    clearing.value = false
  }
}
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 18px">
    <section class="card">
      <div class="row between" style="margin-bottom: 10px">
        <h2 class="card-title" style="margin: 0">📸 活动快照（最多 5 份，不含历史）</h2>
        <span class="badge">{{ snapshots.length }} / 5</span>
      </div>
      <p class="muted" style="font-size: 0.78rem; margin-bottom: 12px">
        彩排与正式场一键切换，误操作可回滚。快照不含抽奖历史；回滚不会自动删除历史，由你自行判断是否清理。
      </p>
      <div class="row" style="margin-bottom: 12px">
        <input v-model="snapshotName" class="input" style="max-width: 280px" placeholder="快照名称（可选）" />
        <button class="btn btn-primary" @click="createSnapshot">＋ 保存快照</button>
      </div>
      <div class="snapshot-list">
        <div v-for="s in snapshots" :key="s.key" class="snapshot-row">
          <div>
            <strong>{{ s.name }}</strong>
            <div class="muted" style="font-size: 0.76rem">
              {{ new Date(s.time).toLocaleString('zh-CN', { hour12: false }) }} · {{ s.participants.length }} 人 / {{ s.prizes.length }} 奖项
            </div>
          </div>
          <div class="row">
            <button class="btn" @click="restoreSnapshot(s.key)">↩ 回滚</button>
            <button class="btn btn-danger" @click="snapshot.remove(s.key).then(refresh)">删除</button>
          </div>
        </div>
        <p v-if="snapshots.length === 0" class="muted">暂无快照</p>
      </div>
    </section>

    <section class="card">
      <h2 class="card-title">🧹 数据管理</h2>
      <p class="muted" style="font-size: 0.82rem">
        清除范围严格限定 <code>luckydraw:</code> 前缀键与 <code>luckydraw-assets</code> / <code>luckydraw-snapshots</code> 两个 IndexedDB，不影响同域其他站点数据。
      </p>
      <div class="row" style="margin-top: 12px">
        <button class="btn btn-danger" @click="step1 = true">清除全部数据</button>
        <span v-if="lastResult" class="muted" style="font-size: 0.78rem">
          上次清除：存储键 {{ lastResult.localStorageKeys }} / 资源 {{ lastResult.assets }} / 快照 {{ lastResult.snapshots }} / 名单 {{ lastResult.participants }} / 奖项 {{ lastResult.prizes }} / 历史 {{ lastResult.history }} / 日志 {{ lastResult.adminLogs }}
        </span>
      </div>
    </section>

    <!-- 弹窗一：清单与不可恢复警告 -->
    <ModalDialog :open="step1" title="⚠️ 清除全部本地数据" width="540px" @close="step1 = false">
      <p style="font-weight: 700; color: var(--color-danger)">此操作不可恢复！将一次性清除：</p>
      <ul class="clear-list">
        <li>全部 <code>luckydraw:</code> 前缀 localStorage（含版本号、配置、名单、奖项、历史、审计日志、音频开关）</li>
        <li>IndexedDB <code>luckydraw-assets</code>（Logo、自定义音频）</li>
        <li>IndexedDB <code>luckydraw-snapshots</code>（全部活动快照）</li>
        <li>所有 Pinia store 重置为初始状态，音频释放，主题恢复默认</li>
      </ul>
      <template #footer>
        <button class="btn" @click="exportConfigJson()">先导出配置 JSON 备份</button>
        <button class="btn" @click="step1 = false">取消</button>
        <button class="btn btn-danger" @click="step1 = false; step2 = true">我已了解，继续</button>
      </template>
    </ModalDialog>

    <!-- 弹窗二：手动输入确认词 -->
    <ModalDialog :open="step2" title="二次确认" width="440px" @close="step2 = false">
      <p>请输入 <strong>清除</strong> 二字以启用删除按钮：</p>
      <input v-model="confirmWord" class="input" placeholder="清除" />
      <template #footer>
        <button class="btn" @click="step2 = false">取消</button>
        <button class="btn btn-danger" :disabled="confirmWord.trim() !== '清除' || clearing" @click="runClear">
          {{ clearing ? '正在清除…' : '确认清除全部数据' }}
        </button>
      </template>
    </ModalDialog>
  </div>
</template>

<style scoped>
.snapshot-list { display: flex; flex-direction: column; gap: 8px; max-height: 260px; overflow: auto; }
.snapshot-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--color-border);
  background: color-mix(in oklch, var(--color-bg), transparent 25%);
}
.clear-list { margin: 10px 0 0 20px; font-size: 0.84rem; display: flex; flex-direction: column; gap: 6px; }
code { color: var(--color-accent); }
</style>

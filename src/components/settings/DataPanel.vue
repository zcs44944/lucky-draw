<script setup lang="ts">
import { computed, ref } from 'vue'
import { clearAllData } from '@/composables/useDataReset'
import {
  exportConfigJson,
  exportWheelCsv,
  exportWheelXlsx,
  exportWinnersCsv,
  exportWinnersXlsx,
  importConfigJson,
} from '@/utils/io'
import { useToast } from '@/composables/useToast'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { useDrawStore } from '@/stores/draw'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useWheelStore } from '@/stores/wheel'
import ModalDialog from '@/components/common/ModalDialog.vue'

const toast = useToast()
const historyStore = useDrawHistoryStore()
const drawStore = useDrawStore()
const participantStore = useParticipantStore()
const prizeStore = usePrizeStore()
const wheelStore = useWheelStore()

const clearHistoryOpen = ref(false)
const clearRosterOpen = ref(false)
const wheelResetOpen = ref(false)
const clearAllOpen = ref(false)
const word = ref('')
const busy = ref(false)

/** 名单中奖历史按奖项排名分组展示（与导出 Excel 顺序一致） */
const groupedHistory = computed(() => {
  const ordered = [...historyStore.items].sort((a, b) => {
    const ai = prizeStore.sorted.findIndex((p) => p.id === a.prizeId)
    const bi = prizeStore.sorted.findIndex((p) => p.id === b.prizeId)
    return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi) || a.timestamp - b.timestamp
  })
  const groups: Array<{ key: string; prizeName: string; winners: Array<{ id: string; name: string }> }> = []
  for (const entry of ordered) {
    const last = groups[groups.length - 1]
    if (last && last.key === entry.prizeId) last.winners.push(...entry.winners)
    else groups.push({ key: entry.prizeId, prizeName: entry.prizeName, winners: [...entry.winners] })
  }
  return groups
})

const totalWinnerCount = computed(() => historyStore.items.reduce((sum, e) => sum + e.winners.length, 0))

function clearDrawHistory() {
  if (drawStore.isDrawing) return
  drawStore.clearRun()
  historyStore.clear()
  clearHistoryOpen.value = false
  toast.push('已清空名单抽奖的已抽记录，释放全部名额；人员名单保持不变')
}

function clearRoster() {
  if (drawStore.isDrawing) return
  participantStore.clear()
  clearRosterOpen.value = false
  toast.push('已清空全部参与人员名单')
}

function resetWheel() {
  wheelStore.resetStockAndHistory()
  wheelResetOpen.value = false
  toast.push('转盘已恢复满库存，并清空领奖记录')
}

async function clear() {
  busy.value = true
  try {
    await clearAllData()
    clearAllOpen.value = false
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
  <div class="data-panels">
    <!-- 名单抽奖：结果、导出、清除 -->
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>🎯 名单抽奖 · 结果与记录</h2>
          <p class="muted">累计 {{ totalWinnerCount }} 人次中奖 · 参与者名单 {{ participantStore.items.length }} 人（与转盘数据互不影响）</p>
        </div>
      </div>

      <div v-if="groupedHistory.length" class="history-summary">
        <div v-for="g in groupedHistory" :key="g.key" class="history-group">
          <span class="prize-pill">{{ g.prizeName }}</span>
          <div class="chips">
            <span v-for="w in g.winners.slice(0, 14)" :key="w.id" class="winner-chip">{{ w.name }}</span>
            <span v-if="g.winners.length > 14" class="muted more">+{{ g.winners.length - 14 }}</span>
          </div>
        </div>
      </div>
      <p v-else class="empty-box">暂无名单抽奖记录，开抽后这里会按奖项排名自动汇总</p>

      <div class="row export-row">
        <button class="btn btn-primary" :disabled="!historyStore.items.length" @click="exportWinnersXlsx(); toast.push('中奖名单 Excel 已导出')">📊 导出中奖名单 Excel</button>
        <button class="btn" :disabled="!historyStore.items.length" @click="exportWinnersCsv(); toast.push('中奖名单 CSV 已导出')">📄 导出 CSV</button>
      </div>

      <div class="action-box">
        <div>
          <strong>清空已抽记录（保留全部名单）</strong>
          <p class="muted">清除 {{ historyStore.items.length }} 条中奖记录，释放「每人最多中奖一次」名额，彩排后正式开抽前用</p>
        </div>
        <button class="btn" :disabled="drawStore.isDrawing || !historyStore.items.length" @click="clearHistoryOpen = true">清空已抽记录</button>
      </div>

      <div class="action-box">
        <div>
          <strong>清空全部参与名单</strong>
          <p class="muted">删除全部 {{ participantStore.items.length }} 位参与者（不影响已抽中奖历史；重新建名单时用）</p>
        </div>
        <button class="btn btn-danger" :disabled="drawStore.isDrawing || !participantStore.items.length" @click="clearRosterOpen = true">清空参与名单</button>
      </div>
    </section>

    <!-- 幸运大转盘：结果、导出、补库存与重置 -->
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>🎡 幸运大转盘 · 结果与库存</h2>
          <p class="muted">已产生 {{ wheelStore.history.length }} 条领奖记录 · 当前剩余礼物 {{ wheelStore.totalRemaining }} 份</p>
        </div>
      </div>

      <div v-if="wheelStore.history.length" class="wheel-records">
        <div v-for="r in wheelStore.history.slice(0, 8)" :key="r.id" class="wheel-record-row">
          <span class="r-emoji">{{ r.emoji }}</span>
          <strong>{{ r.giftName }}</strong>
          <span v-if="r.playerName" class="r-person">{{ r.playerName }}</span>
          <span v-else class="muted">未填上台人</span>
          <span class="r-time muted">{{ new Date(r.timestamp).toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' }) }}</span>
        </div>
        <p v-if="wheelStore.history.length > 8" class="muted more-records">仅预览最近 8 条，导出表格可查看全部 {{ wheelStore.history.length }} 条</p>
      </div>
      <p v-else class="empty-box">暂无转盘领奖记录，转动大转盘后这里会实时列出</p>

      <div class="row export-row">
        <button class="btn btn-primary" :disabled="!wheelStore.history.length" @click="exportWheelXlsx(); toast.push('转盘领奖 Excel 已导出')">📊 导出领奖 Excel</button>
        <button class="btn" :disabled="!wheelStore.history.length" @click="exportWheelCsv(); toast.push('转盘领奖 CSV 已导出')">📄 导出 CSV</button>
      </div>

      <div class="action-box">
        <div>
          <strong>补满礼物库存</strong>
          <p class="muted">所有礼物剩余份数恢复为配置的总份数，保留已有领奖记录（方便连抽几轮）</p>
        </div>
        <button class="btn" @click="wheelStore.refillStock(); toast.push('已把所有礼物补满库存')">📦 补满库存</button>
      </div>

      <div class="action-box">
        <div>
          <strong>重置转盘库存并清空记录</strong>
          <p class="muted">所有礼物恢复满库存，并清空全部 {{ wheelStore.history.length }} 条转盘领奖记录（不影响名单抽奖）</p>
        </div>
        <button class="btn btn-danger" :disabled="!wheelStore.history.length && wheelStore.totalRemaining === wheelStore.gifts.reduce((s, g) => s + g.total, 0)" @click="wheelResetOpen = true">重置转盘数据</button>
      </div>
    </section>

    <!-- 备份与全部数据 -->
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>💾 备份与全部数据</h2>
          <p class="muted">所有数据只保存在这台电脑的当前浏览器里；可提前备份名单、奖项与规则到 JSON，或彻底清理本机数据</p>
        </div>
      </div>

      <div class="row">
        <button class="btn" @click="exportConfigJson(); toast.push('配置备份已导出（不含中奖记录与本机 Logo / MP3 / 开场视频）', 'info', 4200)">💾 备份配置 JSON</button>
        <label class="btn">📥 导入配置 JSON <input type="file" accept=".json" hidden @change="onConfigFile" /></label>
      </div>
      <p class="backup-note">
        ✅ JSON 会带走：参与名单、奖项、规则开关、节奏与主题 / 活动名称。换一台年会电脑打开同一网址后导入即可开始。
        <br />
        ⚠️ JSON <strong>不包含</strong>：已抽中奖记录、活动 Logo、MP3 配音、自定义开场视频（这些只存在原电脑浏览器里，换电脑请重新上传，或提前一起拷到 U 盘）。
      </p>

      <div class="danger-zone">
        <div>
          <strong>清除全部本地数据</strong>
          <p class="muted">同时删除名单抽奖、大转盘的所有配置与记录，以及本机上传的 Logo / MP3 / 开场视频，不可恢复</p>
        </div>
        <button class="btn btn-danger" :disabled="drawStore.isDrawing" @click="clearAllOpen = true">清除全部数据</button>
      </div>
    </section>

    <!-- 统一确认弹窗 -->
    <ModalDialog :open="clearHistoryOpen" title="清空名单抽奖已抽记录" width="440px" @close="clearHistoryOpen = false">
      <p>将删除 <strong>{{ historyStore.items.length }}</strong> 条中奖记录，释放「每人最多中奖一次」的名额；<strong>{{ participantStore.items.length }}</strong> 位人员名单、奖项和转盘数据全部保留。确定继续吗？</p>
      <template #footer>
        <button class="btn" @click="clearHistoryOpen = false">取消</button>
        <button class="btn btn-danger" @click="clearDrawHistory">确认清空已抽记录</button>
      </template>
    </ModalDialog>

    <ModalDialog :open="clearRosterOpen" title="清空全部参与名单" width="420px" @close="clearRosterOpen = false">
      <p>确定删除当前全部 <strong>{{ participantStore.items.length }}</strong> 位参与者吗？奖项与转盘配置不受影响。</p>
      <template #footer>
        <button class="btn" @click="clearRosterOpen = false">取消</button>
        <button class="btn btn-danger" @click="clearRoster">确认清空名单</button>
      </template>
    </ModalDialog>

    <ModalDialog :open="wheelResetOpen" title="重置转盘库存并清空记录" width="440px" @close="wheelResetOpen = false">
      <p>将所有礼物恢复满库存，并清空 <strong>{{ wheelStore.history.length }}</strong> 条转盘领奖记录（不影响名单抽奖）。确定继续吗？</p>
      <template #footer>
        <button class="btn" @click="wheelResetOpen = false">取消</button>
        <button class="btn btn-danger" @click="resetWheel">确认重置</button>
      </template>
    </ModalDialog>

    <ModalDialog :open="clearAllOpen" title="确认清除全部本地数据" width="440px" @close="clearAllOpen = false">
      <p>名单抽奖与大转盘的数据都会被删除，不可恢复。请输入 <strong class="danger-word">清除</strong> 以继续：</p>
      <input v-model="word" class="input confirm-input" placeholder="请输入：清除" />
      <template #footer>
        <button class="btn" @click="exportConfigJson(); toast.push('已先备份配置 JSON')">先备份配置</button>
        <button class="btn" @click="clearAllOpen = false">取消</button>
        <button class="btn btn-danger" :disabled="word.trim() !== '清除' || busy" @click="clear">
          {{ busy ? '清除中…' : '确认清除' }}
        </button>
      </template>
    </ModalDialog>
  </div>
</template>

<style scoped>
.data-panels { display: flex; flex-direction: column; gap: 16px; }
.empty-box {
  padding: 20px 14px;
  border-radius: 12px;
  border: 1px dashed #dbe3ef;
  background: #f8fafc;
  text-align: center;
  font-size: 0.85rem;
  color: #64748b;
}
.history-summary { display: flex; flex-direction: column; gap: 10px; max-height: 250px; overflow-y: auto; }
.history-group { display: flex; align-items: flex-start; gap: 12px; padding: 10px 12px; border-radius: 10px; background: #f8fafc; border: 1px solid #eef2f7; }
.prize-pill { flex-shrink: 0; padding: 3px 10px; border-radius: 999px; background: #eff6ff; color: #1d4ed8; font-size: 0.78rem; font-weight: 700; min-width: 72px; text-align: center; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.winner-chip { padding: 2px 9px; border-radius: 6px; background: #fff; border: 1px solid #e2e8f0; font-size: 0.82rem; font-weight: 600; color: #1e293b; }
.more { font-size: 0.78rem; }
.export-row { margin-top: 14px; margin-bottom: 14px; }
.action-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 13px 16px;
  margin-top: 10px;
  border-radius: 12px;
  border: 1px solid #e8eef7;
  background: #fbfcfe;
}
.action-box strong { font-size: 0.9rem; color: #1e293b; }
.action-box p { font-size: 0.79rem; margin-top: 3px; line-height: 1.5; color: #64748b; }
.action-box .btn { flex-shrink: 0; }
.wheel-records { display: flex; flex-direction: column; gap: 6px; }
.wheel-record-row { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 10px; background: #f8fafc; border: 1px solid #eef2f7; font-size: 0.86rem; }
.r-emoji { font-family: 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif; font-size: 1.15rem; }
.r-person { margin-left: auto; font-weight: 700; color: #2563eb; font-size: 0.82rem; }
.r-time { font-size: 0.76rem; margin-left: 12px; }
.r-person + .r-time, .muted + .r-time { margin-left: auto; }
.more-records { font-size: 0.76rem; padding: 4px 4px 0; }
.danger-zone {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 16px;
  padding: 15px 18px;
  border-radius: 14px;
  border: 1px solid #fecaca;
  background: #fffafa;
}
.danger-zone strong { color: #b91c1c; font-size: 0.9rem; }
.danger-zone p { font-size: 0.8rem; margin-top: 4px; line-height: 1.55; }
.danger-word { color: #dc2626; }
.confirm-input { margin-top: 12px; }
.backup-note {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid #dbeafe;
  background: #f8fbff;
  color: #475569;
  font-size: 0.78rem;
  line-height: 1.75;
}
.backup-note strong { color: #1e293b; }
</style>

<script setup lang="ts">
import { ref } from 'vue'
import { useWheelStore } from '@/stores/wheel'
import { useToast } from '@/composables/useToast'
import { exportWheelCsv, exportWheelXlsx } from '@/utils/io'
import ModalDialog from '@/components/common/ModalDialog.vue'

const store = useWheelStore()
const toast = useToast()
const confirmReset = ref(false)
const EMOJI_PRESETS = ['🎧', '📱', '⌚', '💻', '🎁', '🧧', '☕', '🍵', '🍪', '🔋', '🎒', '🧸', '🍀', '💄', '🏆']

function updateTotal(id: string, event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isFinite(value) || value < 1) return
  store.updateGift(id, { total: Math.min(30, Math.floor(value)) })
}

function addNewGift(emoji = '🎁') {
  try {
    store.addGift({ name: `新礼物 ${store.gifts.length + 1}`, emoji, total: 1 })
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '添加失败')
  }
}
function addNewGiftWithEmoji(emoji: string) {
  addNewGift(emoji)
}
</script>

<template>
  <div class="wheel-panels">
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>幸运转盘礼物</h2>
          <p class="muted">份数 = 转盘格数，多几份就多几格；每抽中一次库存减 1，抽空自动不再出现</p>
        </div>
        <button class="btn btn-primary" @click="addNewGift()">＋ 添加礼物</button>
      </div>

      <div class="gift-table">
        <div class="gift-row header muted">
          <span>图标</span><span>礼物名称</span><span>份数（格数）</span><span>剩余</span><span></span>
        </div>
        <div v-for="g in store.gifts" :key="g.id" class="gift-row">
          <input
            class="input emoji-input"
            :value="g.emoji"
            maxlength="4"
            @change="store.updateGift(g.id, { emoji: ($event.target as HTMLInputElement).value })"
          />
          <input
            class="input"
            :value="g.name"
            @change="store.updateGift(g.id, { name: ($event.target as HTMLInputElement).value })"
          />
          <input class="input" type="number" min="1" max="30" :value="g.total" @change="updateTotal(g.id, $event)" />
          <span class="stock" :class="{ zero: g.remaining === 0 }">{{ g.remaining }} / {{ g.total }}</span>
          <button class="btn btn-danger sm" @click="store.removeGift(g.id)">删除</button>
        </div>
        <p v-if="store.gifts.length === 0" class="muted empty-text">还没有礼物，点击右上角「添加礼物」</p>
      </div>
      <div class="emoji-presets">
        <span class="muted">快捷图标：</span>
        <button v-for="e in EMOJI_PRESETS" :key="e" class="emoji-btn" @click="addNewGiftWithEmoji(e)">{{ e }}</button>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>转盘规则与领奖记录</h2>
          <p class="muted">转盘数据完全独立，不占名单抽奖的名额，也不会混进名单中奖榜</p>
        </div>
      </div>

      <div class="switch-row">
        <div>
          <strong>保留「谢谢参与」格</strong>
          <p class="muted">开启后额外多 1 格谢谢参与（只占 1 格，不稀释太多中奖机会）</p>
        </div>
        <div class="switch-side">
          <span class="switch-state">{{ store.settings.showThanks ? '开' : '关' }}</span>
          <label class="pretty-switch">
            <input type="checkbox" :checked="store.settings.showThanks" @change="store.updateSettings({ showThanks: ($event.target as HTMLInputElement).checked })" />
            <span class="track"></span>
          </label>
        </div>
      </div>

      <div class="switch-row">
        <div>
          <strong>记录上台抽奖人姓名</strong>
          <p class="muted">开启后转盘下方可输入同事名字（或随机请一位），抽完记成「谁中了什么」方便发奖</p>
        </div>
        <div class="switch-side">
          <span class="switch-state">{{ store.settings.recordPlayer ? '开' : '关' }}</span>
          <label class="pretty-switch">
            <input type="checkbox" :checked="store.settings.recordPlayer" @change="store.updateSettings({ recordPlayer: ($event.target as HTMLInputElement).checked })" />
            <span class="track"></span>
          </label>
        </div>
      </div>

      <div class="spin-time">
        <label class="field">
          <span>转盘旋转时长（秒）</span>
          <input
            class="input"
            type="number"
            min="1.5"
            max="12"
            step="0.5"
            :value="store.settings.spinDurationMs / 1000"
            @change="store.updateSettings({ spinDurationMs: Math.round(Number(($event.target as HTMLInputElement).value) * 1000) })"
          />
        </label>
      </div>

      <div class="row">
        <button class="btn" @click="store.refillStock(); toast.push('已把所有礼物补满库存')">📦 补满礼物库存</button>
        <button class="btn btn-primary" :disabled="!store.history.length" @click="exportWheelXlsx(); toast.push('转盘领奖 Excel 已导出')">📊 导出领奖 Excel</button>
        <button class="btn" :disabled="!store.history.length" @click="exportWheelCsv(); toast.push('转盘领奖 CSV 已导出')">📄 导出 CSV</button>
        <button class="btn btn-danger" @click="confirmReset = true">重置库存并清空记录</button>
      </div>
    </section>

    <ModalDialog :open="confirmReset" title="重置转盘库存与记录" width="440px" @close="confirmReset = false">
      <p>将把所有礼物恢复为满库存，并清空 <strong>{{ store.history.length }}</strong> 条转盘领奖记录（不影响名单抽奖）。确定继续吗？</p>
      <template #footer>
        <button class="btn" @click="confirmReset = false">取消</button>
        <button class="btn btn-danger" @click="store.resetStockAndHistory(); confirmReset = false; toast.push('转盘已恢复初始状态')">确认重置</button>
      </template>
    </ModalDialog>
  </div>
</template>

<style scoped>
.wheel-panels { display: flex; flex-direction: column; gap: 16px; }
.gift-table { border: 1px solid var(--color-border); border-radius: 12px; overflow: hidden; }
.gift-row { display: grid; grid-template-columns: 64px 1fr 120px 80px 64px; align-items: center; gap: 10px; padding: 8px 12px; border-bottom: 1px solid var(--color-border); }
.gift-row:last-child { border-bottom: 0; }
.gift-row.header { padding: 9px 12px; font-size: 0.78rem; background: var(--color-surface-2); }
.emoji-input { text-align: center; font-size: 1.2rem; font-family: 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif; }
.stock { font-weight: 700; font-size: 0.86rem; color: var(--color-accent); }
.stock.zero { color: var(--color-danger); }
.btn.sm { padding: 6px 10px; font-size: 0.8rem; }
.empty-text { padding: 16px; text-align: center; font-size: 0.86rem; }
.emoji-presets { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 12px; font-size: 0.8rem; }
.emoji-btn { width: 34px; height: 34px; border-radius: 8px; border: 1px solid var(--color-border); background: var(--color-bg); font-family: 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif; font-size: 1.15rem; transition: transform 120ms ease; }
.emoji-btn:hover { transform: scale(1.12); border-color: var(--color-accent); }
.switch-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--color-border); }
.switch-row p { font-size: 0.78rem; margin-top: 2px; }
.switch-side { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
.switch-state { font-size: 0.86rem; font-weight: 700; min-width: 18px; text-align: right; color: var(--color-text-muted); }
.spin-time { margin: 14px 0; }
.field { display: flex; flex-direction: column; gap: 6px; max-width: 220px; font-size: 0.8rem; color: var(--color-text-muted); }
</style>

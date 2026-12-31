<script setup lang="ts">
import { useWheelStore } from '@/stores/wheel'
import { useToast } from '@/composables/useToast'

const store = useWheelStore()
const toast = useToast()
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

function updateThanksCount(event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  if (!Number.isFinite(value)) return
  store.updateSettings({ thanksCount: Math.max(1, Math.min(12, Math.floor(value))) })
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
          <h2>转盘规则</h2>
          <p class="muted">转盘数据完全独立，不占名单抽奖的名额，也不会混进名单中奖榜</p>
        </div>
      </div>

      <div class="switch-row">
        <div>
          <strong>保留「谢谢参与」格</strong>
          <p class="muted">开启后转盘上会出现「谢谢参与」格，可设置具体出现几个格子</p>
        </div>
        <div class="switch-side">
          <span class="switch-state">{{ store.settings.showThanks ? '开' : '关' }}</span>
          <label class="pretty-switch">
            <input type="checkbox" :checked="store.settings.showThanks" @change="store.updateSettings({ showThanks: ($event.target as HTMLInputElement).checked })" />
            <span class="track"></span>
          </label>
        </div>
      </div>

      <div v-if="store.settings.showThanks" class="thanks-limit">
        <label class="field">
          <span>「谢谢参与」格数（1–12 个）</span>
          <input
            class="input"
            type="number"
            min="1"
            max="12"
            step="1"
            :value="store.settings.thanksCount"
            @change="updateThanksCount"
          />
        </label>
        <p class="muted thanks-limit-tip">
          填写几个，转盘上就会出现几个「谢谢参与」格（例如填 2 就占 2 格、填 3 就占 3 格）。每格概率相等，格子越多，抽中礼物的概率相应变低。
        </p>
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

      <p class="data-tip">领奖记录导出、补满库存、重置库存与清空领奖记录，统一在顶部「结果与数据」标签中管理。</p>
    </section>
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
.thanks-limit {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 12px 0 4px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px dashed var(--color-border);
  background: var(--color-bg);
}
.thanks-limit-tip { font-size: 0.76rem; line-height: 1.6; }
.field { display: flex; flex-direction: column; gap: 6px; max-width: 220px; font-size: 0.8rem; color: var(--color-text-muted); }
.data-tip { margin-top: 14px; padding: 10px 14px; border-radius: 10px; background: var(--color-surface-2); font-size: 0.8rem; color: var(--color-text-muted); }
</style>

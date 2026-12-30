<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useAdminLogStore } from '@/stores/adminLog'
import { useToast } from '@/composables/useToast'

const settingsStore = useSettingsStore()
const participantStore = useParticipantStore()
const prizeStore = usePrizeStore()
const logStore = useAdminLogStore()
const toast = useToast()

const personId = ref('')
const prizeId = ref('')

const fixedRows = computed(() =>
  Object.entries(settingsStore.settings.fixedMap).flatMap(([pid, ids]) =>
    ids.map((id) => ({
      prizeId: pid,
      personId: id,
      personName: participantStore.items.find((p) => p.id === id)?.name ?? '（已移除人员）',
      prizeName: prizeStore.items.find((p) => p.id === pid)?.name ?? '（已移除奖项）',
    })),
  ),
)

const estimateSeconds = computed(() => {
  const totalWinners = prizeStore.sorted.reduce((sum, p) => sum + p.count, 0)
  const s = settingsStore.settings
  const autoRevealMs = s.pauseBetweenWinners ? 0 : totalWinners * s.revealIntervalMs
  return Math.round((autoRevealMs + prizeStore.sorted.length * s.rollingDurationMs) / 1000)
})

function update(patch: Record<string, unknown>) {
  settingsStore.update(patch)
}

function addFixed() {
  if (!personId.value || !prizeId.value) return toast.error('请分别选择人员和奖项')
  const map = { ...settingsStore.settings.fixedMap }
  const list = [...(map[prizeId.value] ?? [])]
  if (!list.includes(personId.value)) {
    list.push(personId.value)
    map[prizeId.value] = list
    update({ fixedMap: map, enableFixed: true })
    logStore.record('addFixed', prizeId.value, [personId.value])
    toast.push('已设为必抽人员')
  } else {
    toast.error('该人员已在该奖项的内定名单中')
  }
}

function removeFixed(pid: string, id: string) {
  const map = { ...settingsStore.settings.fixedMap }
  map[pid] = (map[pid] ?? []).filter((x) => x !== id)
  update({ fixedMap: map })
  logStore.record('removeFixed', pid, [id])
}

function numberInput(key: 'rollingDurationMs' | 'revealIntervalMs', e: Event) {
  const seconds = Number((e.target as HTMLInputElement).value)
  if (!Number.isFinite(seconds) || seconds < 0) return
  update({ [key]: Math.round(seconds * 1000) })
}
</script>

<template>
  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>3. 抽奖规则</h2>
        <p class="muted">奖项按排名依次抽取，每个奖项抽完都会停下来等主持人按「继续抽奖」</p>
      </div>
    </div>

    <div class="switch-row">
      <div>
        <strong>每人最多中奖一次</strong>
        <p class="muted">开：所有人最多被抽中一次；关：纯看运气，同一个人可能抽中多个奖项</p>
      </div>
      <div class="switch-side">
        <span class="switch-state">{{ settingsStore.settings.noRepeat ? '开' : '关' }}</span>
        <label class="pretty-switch">
          <input
            type="checkbox"
            :checked="settingsStore.settings.noRepeat"
            @change="update({ noRepeat: ($event.target as HTMLInputElement).checked })"
          />
          <span class="track"></span>
        </label>
      </div>
    </div>

    <div class="switch-row">
      <div>
        <strong>启用内定名单（必抽人员）</strong>
        <p class="muted">默认关闭。开启后可指定某位同事必中某个奖项，中奖名单会标注「内定」</p>
      </div>
      <div class="switch-side">
        <span class="switch-state">{{ settingsStore.settings.enableFixed ? '开' : '关' }}</span>
        <label class="pretty-switch">
          <input
            type="checkbox"
            :checked="settingsStore.settings.enableFixed"
            @change="update({ enableFixed: ($event.target as HTMLInputElement).checked })"
          />
          <span class="track"></span>
        </label>
      </div>
    </div>

    <div v-if="settingsStore.settings.enableFixed" class="fixed-box">
      <div class="row">
        <select v-model="personId" class="select" style="max-width: 220px">
          <option value="">选择人员…</option>
          <option v-for="p in participantStore.items" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
        <span>必中</span>
        <select v-model="prizeId" class="select" style="max-width: 220px">
          <option value="">选择奖项…</option>
          <option v-for="p in prizeStore.sorted" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
        <button class="btn btn-primary" @click="addFixed">＋ 添加</button>
      </div>
      <div class="fixed-list">
        <span v-for="(r, i) in fixedRows" :key="`${r.prizeId}-${r.personId}-${i}`" class="fixed-chip">
          {{ r.personName }} → {{ r.prizeName }}
          <button @click="removeFixed(r.prizeId, r.personId)">✕</button>
        </span>
        <span v-if="fixedRows.length === 0" class="muted">暂无内定人员</span>
      </div>
      <p class="muted" style="font-size: 0.74rem; margin-top: 8px">
        内定变更会写入本地自查日志（无防篡改，不构成强证据）。
      </p>
    </div>

    <div class="switch-row">
      <div>
        <strong>多人中奖时，每出一个都等我按继续</strong>
        <p class="muted">
          开：同一奖项内每弹出一位中奖者就暂停，主持人控场更有悬念；关：同一奖项内按设定间隔自动接连弹出（奖项之间仍会暂停）
        </p>
      </div>
      <div class="switch-side">
        <span class="switch-state">{{ settingsStore.settings.pauseBetweenWinners ? '开' : '关' }}</span>
        <label class="pretty-switch">
          <input
            type="checkbox"
            :checked="settingsStore.settings.pauseBetweenWinners"
            @change="update({ pauseBetweenWinners: ($event.target as HTMLInputElement).checked })"
          />
          <span class="track"></span>
        </label>
      </div>
    </div>

    <h3 class="section-sub">抽奖节奏</h3>
    <div class="timing-grid">
      <label class="field">
        <span>圈内名字碰撞滚动时长（秒）</span>
        <input
          class="input"
          type="number"
          min="0.5"
          max="20"
          step="0.5"
          :value="settingsStore.settings.rollingDurationMs / 1000"
          @input="numberInput('rollingDurationMs', $event)"
        />
      </label>
      <label class="field">
        <span>自动接连弹出时的间隔（秒）</span>
        <input
          class="input"
          type="number"
          min="0.2"
          max="10"
          step="0.1"
          :disabled="settingsStore.settings.pauseBetweenWinners"
          :value="settingsStore.settings.revealIntervalMs / 1000"
          @input="numberInput('revealIntervalMs', $event)"
        />
      </label>
    </div>
    <p class="estimate">
      纯滚动{{ settingsStore.settings.pauseBetweenWinners ? '' : '与自动弹出' }}耗时约 {{ estimateSeconds }} 秒；暂停期间由主持人自由控场，不占固定时长。
    </p>
  </section>
</template>

<style scoped>
.field { display: flex; flex-direction: column; gap: 6px; font-size: 0.8rem; color: var(--color-text-muted); }
.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid var(--color-border);
}
.switch-row p { font-size: 0.78rem; margin-top: 2px; }
.switch-side { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
.switch-state { font-size: 0.86rem; font-weight: 700; min-width: 18px; text-align: right; color: var(--color-text-muted); }
.section-sub { margin-top: 22px; font-size: 0.98rem; font-weight: 800; }
.fixed-box { padding: 14px; margin-top: 14px; border-radius: 10px; border: 1px solid var(--color-border); background: var(--color-bg); }
.fixed-list { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.fixed-chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: var(--color-surface-2); font-size: 0.82rem; }
.fixed-chip button { border: 0; background: transparent; color: var(--color-text-muted); }
.timing-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-top: 10px; }
.estimate { margin-top: 12px; font-size: 0.84rem; color: var(--color-accent); }
</style>

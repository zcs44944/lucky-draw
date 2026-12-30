<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useAdminLogStore } from '@/stores/adminLog'
import { useToast } from '@/composables/useToast'
import AuditLogList from '@/components/admin/AuditLogList.vue'

const settingsStore = useSettingsStore()
const participantStore = useParticipantStore()
const prizeStore = usePrizeStore()
const logStore = useAdminLogStore()
const toast = useToast()

const selectedKey = ref('global')
const selectedPersonId = ref('')
const options = computed(() => [
  { id: 'global', label: '🌐 全局（所有奖项）' },
  ...prizeStore.sorted.map((p) => ({ id: p.id, label: `🏆 ${p.name}` })),
])

function listFor(map: 'fixedMap' | 'excludeMap'): string[] {
  return settingsStore.settings[map][selectedKey.value] ?? []
}
function namesFor(ids: string[]): string {
  return ids.map((id) => participantStore.items.find((p) => p.id === id)?.name ?? id).join('、')
}

function addTo(map: 'fixedMap' | 'excludeMap') {
  const id = selectedPersonId.value
  if (!id) return toast.error('请先选择参与者')
  const current = [...listFor(map)]
  if (current.includes(id)) return toast.error('该人员已在名单中')
  current.push(id)
  settingsStore.update({ [map]: { ...settingsStore.settings[map], [selectedKey.value]: current } })
  logStore.record(map === 'fixedMap' ? 'addFixed' : 'addExclude', selectedKey.value, [id])
  selectedPersonId.value = ''
  toast.push('已更新名单并写入本地审计日志')
}

function removeFrom(map: 'fixedMap' | 'excludeMap', id: string) {
  const current = listFor(map).filter((x) => x !== id)
  settingsStore.update({ [map]: { ...settingsStore.settings[map], [selectedKey.value]: current } })
  logStore.record(map === 'fixedMap' ? 'removeFixed' : 'removeExclude', selectedKey.value, [id])
}

function updateSecret(secret: string) {
  settingsStore.update({ adminSecret: secret })
}

function toggleEntry(enabled: boolean) {
  settingsStore.update({ enableLogoTapEntry: enabled })
}
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 18px">
    <section class="card">
      <div class="row between">
        <h1 class="card-title" style="margin: 0">🔍 定向配置（默认关闭 · 可整体删除）</h1>
        <button class="btn" @click="$router.push('/')">返回抽奖</button>
      </div>
      <p class="notice">
        透明比隐藏更值得信任：建议主办方在活动中主动说明是否使用了此能力。中奖结果会标注 <code>isFixed</code>，
        <strong>排除优先级高于必中</strong>；关闭总开关后算法层会直接丢弃两张表（等价空对象）。
      </p>
      <p class="notice danger">
        <strong>安全提示：</strong><code>adminSecret</code> 明文存储在 localStorage，任何能打开 DevTools 的人都可以看到。
        它仅用于简易入口校验，<strong>不是安全机制</strong>。请勿使用高敏感密钥。
      </p>

      <div class="grid-2" style="margin-top: 14px">
        <div class="field">
          <span>访问密钥（简易入口校验，非安全机制）</span>
          <div class="row">
            <input
              class="input"
              type="password"
              :value="settingsStore.settings.adminSecret"
              placeholder="设置自定义密钥"
              @input="updateSecret(($event.target as HTMLInputElement).value)"
            />
            <button class="btn btn-danger" @click="settingsStore.resetAdminSecret(); $router.push('/settings')">
              重置为空并关闭入口
            </button>
          </div>
        </div>
        <div class="field">
          <span>入口方式</span>
          <label class="row">
            <input
              type="checkbox"
              :checked="settingsStore.settings.enableLogoTapEntry"
              @change="toggleEntry(($event.target as HTMLInputElement).checked)"
            />
            启用「Logo 连点 5 次」入口
          </label>
          <span class="muted" style="font-size: 0.76rem">另支持 URL <code>?secret=自定义密钥</code> 与设置页密码弹窗</span>
        </div>
      </div>
    </section>

    <section class="card">
      <h2 class="card-title">🎯 必中 / 排除名单</h2>
      <div class="row" style="margin-bottom: 14px">
        <select v-model="selectedKey" class="select" style="max-width: 240px">
          <option v-for="opt in options" :key="opt.id" :value="opt.id">{{ opt.label }}</option>
        </select>
        <select v-model="selectedPersonId" class="select" style="max-width: 240px">
          <option value="">选择参与者…</option>
          <option v-for="p in participantStore.items" :key="p.id" :value="p.id">
            {{ p.name }}{{ p.department ? ` · ${p.department}` : '' }}
          </option>
        </select>
        <button class="btn btn-primary" @click="addTo('fixedMap')">＋ 设为必中</button>
        <button class="btn btn-danger" @click="addTo('excludeMap')">＋ 设为排除</button>
      </div>

      <div class="grid-2">
        <div>
          <h3 style="font-size: 0.9rem; margin-bottom: 8px">✅ 必中名单（{{ listFor('fixedMap').length }}）</h3>
          <div class="row">
            <span v-for="id in listFor('fixedMap')" :key="id" class="chip">
              {{ namesFor([id]) }} <button @click="removeFrom('fixedMap', id)">✕</button>
            </span>
            <span v-if="listFor('fixedMap').length === 0" class="muted">无</span>
          </div>
        </div>
        <div>
          <h3 style="font-size: 0.9rem; margin-bottom: 8px">🚫 排除名单（{{ listFor('excludeMap').length }}）</h3>
          <div class="row">
            <span v-for="id in listFor('excludeMap')" :key="id" class="chip exclude">
              {{ namesFor([id]) }} <button @click="removeFrom('excludeMap', id)">✕</button>
            </span>
            <span v-if="listFor('excludeMap').length === 0" class="muted">无</span>
          </div>
        </div>
      </div>
    </section>

    <AuditLogList />
  </div>
</template>

<style scoped>
.notice {
  font-size: 0.82rem;
  color: var(--color-text-muted);
  padding: 10px 12px;
  border-radius: 10px;
  background: color-mix(in oklch, var(--color-bg), transparent 25%);
  margin-top: 10px;
}
.notice.danger { border: 1px solid color-mix(in oklch, var(--color-danger), transparent 60%); }
code { color: var(--color-accent); }
.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.8rem;
  background: color-mix(in oklch, var(--color-success), transparent 82%);
}
.chip.exclude { background: color-mix(in oklch, var(--color-danger), transparent 82%); }
.chip button { border: 0; background: transparent; color: inherit; }
</style>

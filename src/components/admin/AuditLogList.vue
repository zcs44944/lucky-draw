<script setup lang="ts">
import { useAdminLogStore } from '@/stores/adminLog'
import { useParticipantStore } from '@/stores/participant'

const logStore = useAdminLogStore()
const participantStore = useParticipantStore()

const ACTION_LABEL: Record<string, string> = {
  addFixed: '新增必中',
  removeFixed: '移除必中',
  addExclude: '新增排除',
  removeExclude: '移除排除',
}

function namesOf(ids: string[]): string {
  return ids
    .map((id) => participantStore.items.find((p) => p.id === id)?.name ?? id)
    .join('、')
}
</script>

<template>
  <section class="card">
    <div class="row between" style="margin-bottom: 8px">
      <h2 class="card-title" style="margin: 0">🧾 本地审计日志（{{ logStore.items.length }}）</h2>
      <button class="btn btn-danger" @click="logStore.clear()">清空日志</button>
    </div>
    <p class="disclaimer">
      声明：日志仅保存在本地浏览器存储中，无签名、无防篡改机制，仅用于活动主办方自查。<strong>不构成强证据，不具备司法凭证效力。</strong>
      仅记录名单变更，不记录开关与密钥变更。
    </p>
    <div class="log-list">
      <div v-for="log in logStore.items" :key="log.id" class="log-row">
        <span class="badge">{{ ACTION_LABEL[log.action] }}</span>
        <span class="muted">{{ new Date(log.time).toLocaleString('zh-CN', { hour12: false }) }}</span>
        <span>{{ log.prizeKey === 'global' ? '全局' : log.prizeKey }}</span>
        <span>{{ namesOf(log.participantIds) }}</span>
      </div>
      <p v-if="logStore.items.length === 0" class="muted">暂无名单变更记录</p>
    </div>
  </section>
</template>

<style scoped>
.disclaimer {
  font-size: 0.78rem;
  color: var(--color-text-muted);
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid color-mix(in oklch, var(--color-danger), transparent 65%);
  margin-bottom: 12px;
}
.log-list { max-height: 300px; overflow: auto; display: flex; flex-direction: column; gap: 6px; }
.log-row {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  font-size: 0.82rem;
  padding: 8px 10px;
  border-radius: 8px;
  background: color-mix(in oklch, var(--color-bg), transparent 25%);
}
</style>

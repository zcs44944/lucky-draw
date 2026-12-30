<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

const props = withDefaults(
  defineProps<{ open: boolean; title: string; width?: string }>(),
  { width: '560px' },
)
const emit = defineEmits<{ close: [] }>()

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) emit('close')
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
        <div class="modal" :style="{ maxWidth: width }" role="dialog" aria-modal="true" :aria-label="title">
          <header class="modal-head">
            <div class="modal-title-wrap">
              <span class="modal-accent"></span>
              <h3>{{ title }}</h3>
            </div>
            <button class="icon-btn" aria-label="关闭弹窗" title="关闭（Esc）" @click="emit('close')">✕</button>
          </header>
          <div class="modal-body"><slot /></div>
          <footer v-if="$slots.footer" class="modal-foot"><slot name="footer" /></footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* 弹窗统一固定为设置页同款干净浅色设计，不受 Teleport 到 body 或当前舞台主题影响 */
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 500;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgb(15 23 42 / 42%);
  backdrop-filter: blur(6px);
}
.modal {
  --color-bg: #f8fafc;
  --color-surface: #ffffff;
  --color-surface-2: #f1f5f9;
  --color-text: #0f172a;
  --color-text-muted: #64748b;
  --color-border: #e2e8f0;
  --color-primary: #2563eb;
  --color-accent: #2563eb;
  --color-danger: #dc2626;
  --glow: none;
  --font-display: 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif;
  --font-number: system-ui, sans-serif;

  width: 100%;
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  border-radius: 20px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #0f172a;
  font-family: var(--font-display);
  box-shadow: 0 28px 70px rgb(15 23 42 / 24%), 0 4px 16px rgb(15 23 42 / 8%);
  overflow: hidden;
}
.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 24px;
  border-bottom: 1px solid #eef2f7;
}
.modal-title-wrap { display: flex; align-items: center; gap: 10px; }
.modal-accent { width: 4px; height: 18px; border-radius: 99px; background: #2563eb; }
.modal-head h3 { font-size: 1.08rem; font-weight: 800; color: #0f172a; letter-spacing: 0.02em; }
.modal-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 24px;
  border-top: 1px solid #eef2f7;
  background: #f8fafc;
}
.modal-body {
  padding: 20px 24px;
  overflow: auto;
  font-size: 0.92rem;
  line-height: 1.65;
}
.icon-btn {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  border: 0;
  background: transparent;
  font-size: 0.95rem;
  color: #64748b;
  transition: background 150ms ease, color 150ms ease;
}
.icon-btn:hover { background: #f1f5f9; color: #0f172a; }
.modal-fade-enter-active { transition: opacity 200ms ease; }
.modal-fade-enter-active .modal { animation: modal-pop 260ms cubic-bezier(0.16, 1, 0.3, 1); }
.modal-fade-leave-active { transition: opacity 160ms ease; }
.modal-fade-leave-to { opacity: 0; }
@keyframes modal-pop {
  from { opacity: 0; transform: scale(0.96) translateY(10px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
</style>

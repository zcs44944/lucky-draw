import { ref } from 'vue'

export interface ToastMessage {
  id: number
  text: string
  type: 'info' | 'error'
}

const messages = ref<ToastMessage[]>([])
let seq = 0

export function useToast() {
  const push = (text: string, type: 'info' | 'error' = 'info', duration = 3600) => {
    const id = ++seq
    messages.value.push({ id, text, type })
    window.setTimeout(() => {
      messages.value = messages.value.filter((m) => m.id !== id)
    }, duration)
  }
  return { messages, push, info: (t: string) => push(t), error: (t: string) => push(t, 'error') }
}

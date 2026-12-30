import { ref } from 'vue'
import { useSettingsStore } from '@/stores/settings'

/** 简易入口校验，非安全机制；密钥明文存 localStorage */
const unlocked = ref(false)

export function useAdminGate() {
  const settingsStore = useSettingsStore()

  function verify(secret: string): boolean {
    const expected = settingsStore.settings.adminSecret
    if (!settingsStore.settings.enableAdmin) return false
    if (!expected) return false
    return secret === expected
  }

  function unlock(secret: string): boolean {
    if (!verify(secret)) return false
    unlocked.value = true
    return true
  }

  /** URL ?secret=自定义密钥 入口；总开关关闭时不生效 */
  function checkUrlSecret(): boolean {
    const param = new URLSearchParams(window.location.search).get('secret')
    if (!param) return false
    return unlock(param)
  }

  function lock(): void {
    unlocked.value = false
  }

  return { unlocked, verify, unlock, checkUrlSecret, lock }
}

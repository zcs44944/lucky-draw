import { ref } from 'vue'
import { registerSW } from 'virtual:pwa-register'

/**
 * PWA 注册边界：Service Worker 仅在 HTTPS 或 localhost 下生效。
 * 通过局域网 IP（如 http://192.168.x.x:3000）打开时安装与离线缓存不可用，但抽奖功能正常。
 * SW 只缓存代码与静态资源，抽奖数据始终保存在本地存储，不涉及同步。
 */
export function canRegisterSw(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    (window.location.protocol === 'https:' ||
      ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname))
  )
}

export function usePwa() {
  const needRefresh = ref(false)
  const offlineReady = ref(false)

  if (canRegisterSw()) {
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        needRefresh.value = true
      },
      onOfflineReady() {
        offlineReady.value = true
      },
    })
    return {
      needRefresh,
      offlineReady,
      refresh: () => {
        void updateSW(true)
      },
    }
  }

  return { needRefresh, offlineReady, refresh: () => window.location.reload() }
}

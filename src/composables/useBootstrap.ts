import { onMounted, ref } from 'vue'
import { checkVersion, setVersion } from '@/composables/useStorage'
import { useToast } from '@/composables/useToast'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useSettingsStore } from '@/stores/settings'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { useWheelStore } from '@/stores/wheel'
import { useAdminLogStore } from '@/stores/adminLog'
import { seedDemoIfRequested } from '@/composables/useDemoSeed'
import { useTheme } from '@/composables/useTheme'

export function useBootstrap() {
  const toast = useToast()
  const versionOutdated = ref(false)
  const bootError = ref('')

  onMounted(() => {
    const stores = [
      useParticipantStore(),
      usePrizeStore(),
      useSettingsStore(),
      useDrawHistoryStore(),
      useWheelStore(),
      useAdminLogStore(),
    ]
    try {
      stores.forEach((store) => store.load())
      seedDemoIfRequested()
      useTheme().applyTheme()
      versionOutdated.value = checkVersion()
      if (versionOutdated.value) {
        toast.push('配置版本过旧，可选择重置或忽略继续', 'error', 8000)
      } else {
        setVersion()
      }
    } catch (error) {
      bootError.value = error instanceof Error ? error.message : String(error)
      toast.error(`本地数据读取失败：${bootError.value}`)
    }
  })

  function resetVersion(): void {
    setVersion()
    versionOutdated.value = false
    window.location.reload()
  }

  function ignoreVersion(): void {
    setVersion()
    versionOutdated.value = false
  }

  return { versionOutdated, bootError, resetVersion, ignoreVersion }
}

import { computed } from 'vue'
import type { ThemeName } from '@/types'
import { useSettingsStore } from '@/stores/settings'
import { ASSETS_DB, idbDelete, idbGet, idbPut } from '@/composables/useStorage'
import { makeId } from '@/stores/participant'

export const THEMES: Array<{ id: ThemeName; label: string; icon: string }> = [
  { id: 'festive', label: '喜庆红金', icon: '🧧' },
  { id: 'tech', label: '科技蓝紫', icon: '🚀' },
  { id: 'minimal', label: '极简黑白', icon: '⚪' },
]

const EXTRA_TINT_KEY = 'luckydraw:primaryTint'

export function useTheme() {
  const settingsStore = useSettingsStore()
  const current = computed(() => settingsStore.settings.theme)

  function applyTheme(theme: ThemeName = current.value): void {
    document.documentElement.setAttribute('data-theme', theme)
    const tint = localStorage.getItem(EXTRA_TINT_KEY)
    if (tint) document.documentElement.style.setProperty('--color-primary', tint)
    else document.documentElement.style.removeProperty('--color-primary')
  }

  function setTheme(theme: ThemeName): void {
    settingsStore.update({ theme })
    applyTheme(theme)
  }

  function setTint(color: string | null): void {
    if (color) localStorage.setItem(EXTRA_TINT_KEY, color)
    else localStorage.removeItem(EXTRA_TINT_KEY)
    applyTheme()
  }

  /** 限制 2MB；超过自动压缩至长边 512px，写入 IndexedDB，settings 仅保存 key */
  async function saveLogo(file: File): Promise<string> {
    if (!file.type.startsWith('image/')) throw new Error('请选择图片文件')
    let blob: Blob = file
    if (file.size > 2 * 1024 * 1024) {
      blob = await compressImage(file, 512)
    }
    const key = makeId('logo')
    await idbPut(ASSETS_DB, key, blob)
    const oldKey = settingsStore.settings.logoKey
    settingsStore.update({ logoKey: key })
    if (oldKey) await idbDelete(ASSETS_DB, oldKey).catch(() => undefined)
    return key
  }

  async function getLogoUrl(): Promise<string | null> {
    const key = settingsStore.settings.logoKey
    if (!key) return null
    const blob = await idbGet<Blob>(ASSETS_DB, key)
    return blob ? URL.createObjectURL(blob) : null
  }

  return { current, applyTheme, setTheme, setTint, saveLogo, getLogoUrl }
}

function compressImage(file: File, maxSide: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        URL.revokeObjectURL(url)
        return reject(new Error('图片压缩失败'))
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url)
          if (blob) resolve(blob)
          else reject(new Error('图片压缩失败'))
        },
        'image/webp',
        0.82,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('无法读取图片'))
    }
    img.src = url
  })
}

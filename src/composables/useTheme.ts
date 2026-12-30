import { computed, ref, watch } from 'vue'
import type { ThemeName } from '@/types'
import { useSettingsStore } from '@/stores/settings'
import { ASSETS_DB, idbDelete, idbGet, idbPut } from '@/composables/useStorage'
import { makeId } from '@/stores/participant'

/** 三套完整不同的视觉风格：背景层、光效、字体与舞台装饰均在各自主题中独立定义 */
export const THEMES: Array<{ id: ThemeName; label: string; icon: string; desc: string }> = [
  { id: 'tech', label: '星际深空', icon: '🌌', desc: '深空星轨 · 全息霓虹' },
  { id: 'festive', label: '盛典金红', icon: '🏮', desc: '红金光幕 · 舞台聚光' },
  { id: 'minimal', label: '极简白昼', icon: '◻️', desc: '纯白留白 · 柔光几何' },
]

/** 全局共享的活动 Logo ObjectURL，所有舞台组件与设置页同步响应 */
const sharedLogoUrl = ref<string | null>(null)
let loadedLogoKey: string | null | undefined

async function refreshSharedLogo(logoKey: string | undefined): Promise<void> {
  const normalized = logoKey ?? null
  if (normalized === loadedLogoKey) return
  loadedLogoKey = normalized
  const prev = sharedLogoUrl.value
  sharedLogoUrl.value = null
  if (prev) URL.revokeObjectURL(prev)
  if (!normalized) return
  const blob = await idbGet<Blob>(ASSETS_DB, normalized).catch(() => null)
  // 读取期间用户又换了 Logo 时丢弃过期结果
  if (loadedLogoKey !== normalized || !blob) return
  sharedLogoUrl.value = URL.createObjectURL(blob)
}

export function useTheme() {
  const settingsStore = useSettingsStore()
  const current = computed(() => settingsStore.settings.theme)

  watch(
    () => settingsStore.settings.logoKey,
    (key) => void refreshSharedLogo(key),
    { immediate: true },
  )

  function applyTheme(theme: ThemeName = current.value): void {
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.style.removeProperty('--color-primary')
  }

  function setTheme(theme: ThemeName): void {
    settingsStore.update({ theme })
    applyTheme(theme)
  }

  async function saveLogo(file: File): Promise<string> {
    if (!file.type.startsWith('image/')) throw new Error('请选择图片文件')
    let blob: Blob = file
    if (file.size > 2 * 1024 * 1024) blob = await compressImage(file, 512)
    const key = makeId('logo')
    await idbPut(ASSETS_DB, key, blob)
    const oldKey = settingsStore.settings.logoKey
    settingsStore.update({ logoKey: key })
    if (oldKey) await idbDelete(ASSETS_DB, oldKey).catch(() => undefined)
    return key
  }

  async function removeLogo(): Promise<void> {
    const oldKey = settingsStore.settings.logoKey
    settingsStore.update({ logoKey: undefined })
    if (oldKey) await idbDelete(ASSETS_DB, oldKey).catch(() => undefined)
  }

  async function getLogoUrl(): Promise<string | null> {
    return sharedLogoUrl.value
  }

  return { current, logoUrl: sharedLogoUrl, applyTheme, setTheme, saveLogo, removeLogo, getLogoUrl }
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

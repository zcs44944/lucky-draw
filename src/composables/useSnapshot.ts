import type { Snapshot } from '@/types'
import { snapshotSchema } from '@/utils/validator'
import { SNAPSHOTS_DB, idbDelete, idbGet, idbKeys, idbPut } from '@/composables/useStorage'
import { makeId, useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'

export const MAX_SNAPSHOTS = 5
export const ROLLBACK_HINT =
  '历史记录保留，可能与当前参与者名单不一致，建议回滚后清空历史或重新抽奖'

interface StoredSnapshot extends Snapshot {
  key: string
}

export function useSnapshot() {
  const toast = useToast()

  async function list(): Promise<StoredSnapshot[]> {
    const keys = await idbKeys(SNAPSHOTS_DB)
    const items = await Promise.all(
      keys.map(async (key) => {
        const raw = await idbGet<unknown>(SNAPSHOTS_DB, key)
        const parsed = snapshotSchema.safeParse(raw)
        if (!parsed.success) return null
        return { key, ...(parsed.data as Snapshot) }
      }),
    )
    return items
      .filter((x): x is StoredSnapshot => x !== null)
      .sort((a, b) => b.time - a.time)
  }

  async function create(name?: string): Promise<void> {
    const participants = useParticipantStore().items
    const prizes = usePrizeStore().items
    const settings = useSettingsStore().settings
    const snapshot: Snapshot = {
      name: name?.trim() || `快照 ${new Date().toLocaleString('zh-CN', { hour12: false })}`,
      time: Date.now(),
      participants: structuredClone(participants),
      prizes: structuredClone(prizes),
      settings: structuredClone(settings),
    }
    await idbPut(SNAPSHOTS_DB, makeId('snap'), snapshot)
    const all = await list()
    for (const old of all.slice(MAX_SNAPSHOTS)) {
      await idbDelete(SNAPSHOTS_DB, old.key)
    }
    toast.push('活动快照已保存（最多保留 5 份）')
  }

  /** 回滚只恢复名单与配置，绝不自动删除历史记录 */
  async function restore(key: string): Promise<void> {
    const raw = await idbGet<unknown>(SNAPSHOTS_DB, key)
    const parsed = snapshotSchema.safeParse(raw)
    if (!parsed.success) throw new Error('快照数据校验失败，无法回滚')
    const snapshot = parsed.data as Snapshot
    useParticipantStore().replaceAll(structuredClone(snapshot.participants))
    usePrizeStore().replaceAll(structuredClone(snapshot.prizes))
    useSettingsStore().update(structuredClone(snapshot.settings))
    toast.push(ROLLBACK_HINT, 'info', 9000)
  }

  async function remove(key: string): Promise<void> {
    await idbDelete(SNAPSHOTS_DB, key)
    toast.push('已删除该快照')
  }

  return { list, create, restore, remove }
}

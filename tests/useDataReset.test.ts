import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { clearAllData } from '@/composables/useDataReset'
import {
  ASSETS_DB,
  BLOCKED_MESSAGE,
  deleteDatabase,
  idbPut,
  prefixKeys,
  SNAPSHOTS_DB,
} from '@/composables/useStorage'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { useAdminLogStore } from '@/stores/adminLog'
import { DEFAULT_SETTINGS } from '@/utils/validator'

async function ensureDatabases() {
  await idbPut(ASSETS_DB, 'logo-1', new Blob(['logo']))
  await idbPut(SNAPSHOTS_DB, 'snap-1', {
    name: '彩排',
    time: 1,
    participants: [],
    prizes: [],
    settings: DEFAULT_SETTINGS,
  })
}

beforeEach(async () => {
  vi.restoreAllMocks()
  localStorage.clear()
  setActivePinia(createPinia())
  await deleteDatabase(ASSETS_DB).catch(() => undefined)
  await deleteDatabase(SNAPSHOTS_DB).catch(() => undefined)
})

describe('clearAllData', () => {
  it('19 / 22. 清除后无 luckydraw: 前缀 key，返回统计数量正确', async () => {
    await ensureDatabases()
    localStorage.setItem('luckydraw:participants', '[]')
    localStorage.setItem('luckydraw:version', '1')
    useParticipantStore().add({ name: '张三' })
    useParticipantStore().add({ name: '李四' })
    usePrizeStore().add({ name: '一等奖', description: '奖品', count: 1, noRepeat: true })
    useDrawHistoryStore().items.push({
      prizeId: 'x',
      prizeName: '一等奖',
      winners: [{ id: 'p1', name: '张三', isFixed: false }],
      timestamp: 1,
      prizeDescription: '',
      activityName: '活动',
    })
    useDrawHistoryStore().save()
    useAdminLogStore().record('addFixed', 'global', ['p1'])

    const result = await clearAllData()
    expect(prefixKeys()).toEqual([])
    expect(result.localStorageKeys).toBeGreaterThanOrEqual(5)
    expect(result.assets).toBe(1)
    expect(result.snapshots).toBe(1)
    expect(result.participants).toBe(2)
    expect(result.prizes).toBe(1)
    expect(result.history).toBe(1)
    expect(result.adminLogs).toBe(1)
  })

  it('20. 清除后两个 IndexedDB 不存在', async () => {
    await ensureDatabases()
    await clearAllData()
    const dbs = await indexedDB.databases()
    const names = dbs.map((d) => d.name)
    expect(names).not.toContain(ASSETS_DB)
    expect(names).not.toContain(SNAPSHOTS_DB)
  })

  it('21. 不删除非 luckydraw: 前缀的同域数据（关键安全断言）', async () => {
    await ensureDatabases()
    localStorage.setItem('other-app:token', 'keep-me')
    localStorage.setItem('theme', 'dark')
    await clearAllData()
    expect(localStorage.getItem('other-app:token')).toBe('keep-me')
    expect(localStorage.getItem('theme')).toBe('dark')
  })

  it('23. deleteDatabase 被占用时 5 秒超时 reject，不永久挂起', async () => {
    vi.useFakeTimers()
    // 模拟其他标签页占用导致事件永不回调
    const spy = vi.spyOn(indexedDB, 'deleteDatabase').mockImplementation(
      () => ({ onsuccess: null, onerror: null, onblocked: null }) as unknown as IDBOpenDBRequest,
    )
    const promise = deleteDatabase('blocked-db')
    const assertion = expect(promise).rejects.toThrow(BLOCKED_MESSAGE)
    await vi.advanceTimersByTimeAsync(5000)
    await assertion
    expect(spy).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })
})

import { z } from 'zod'
import { formatZodError, SCHEMA_VERSION, VERSION_KEY } from '@/utils/validator'

export const PREFIX = 'luckydraw:'
export const ASSETS_DB = 'luckydraw-assets'
export const SNAPSHOTS_DB = 'luckydraw-snapshots'

export const QUOTA_MESSAGE =
  '存储空间不足，建议优先清理快照、自定义音频或 Logo 等大体积数据；历史记录体积较小，通常不是主因'

export const BLOCKED_MESSAGE =
  '删除被其他标签页占用，请关闭其他 LuckyDraw 标签页后重试'

export function makeKey(name: string): string {
  return name.startsWith(PREFIX) ? name : `${PREFIX}${name}`
}

export function isQuotaError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  )
}

/** localStorage 适配：读回统一过 Zod 校验 */
export function getLocal<T>(name: string, schema: z.ZodType<T>): T | null {
  const raw = localStorage.getItem(makeKey(name))
  if (raw === null) return null
  try {
    return schema.parse(JSON.parse(raw)) as T
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error(`${makeKey(name)} 校验失败：${formatZodError(error)}`)
    }
    throw new Error(`${makeKey(name)} 内容不是合法 JSON`)
  }
}

export function setLocal<T>(name: string, value: T): void {
  try {
    localStorage.setItem(makeKey(name), JSON.stringify(value))
  } catch (error) {
    if (isQuotaError(error)) throw new Error(QUOTA_MESSAGE)
    throw error
  }
}

export function removeLocal(name: string): void {
  localStorage.removeItem(makeKey(name))
}

export function prefixKeys(): string[] {
  return Object.keys(localStorage).filter((k) => k.startsWith(PREFIX))
}

export function checkVersion(): boolean {
  const raw = localStorage.getItem(VERSION_KEY)
  if (raw === null) {
    localStorage.setItem(VERSION_KEY, String(SCHEMA_VERSION))
    return false
  }
  return raw !== String(SCHEMA_VERSION)
}

export function setVersion(): void {
  localStorage.setItem(VERSION_KEY, String(SCHEMA_VERSION))
}

// ---------------- IndexedDB ----------------

export function openDatabase(dbName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('items')) {
        db.createObjectStore('items')
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error(`无法打开数据库 ${dbName}`))
    request.onblocked = () => reject(new Error(BLOCKED_MESSAGE))
  })
}

export async function idbGet<T>(dbName: string, key: string): Promise<T | undefined> {
  const db = await openDatabase(dbName)
  return new Promise((resolve, reject) => {
    const tx = db.transaction('items', 'readonly')
    const req = tx.objectStore('items').get(key)
    req.onsuccess = () => {
      db.close()
      resolve(req.result as T | undefined)
    }
    req.onerror = () => {
      db.close()
      reject(req.error)
    }
  })
}

export async function idbPut<T>(dbName: string, key: string, value: T): Promise<void> {
  const db = await openDatabase(dbName)
  return new Promise((resolve, reject) => {
    const tx = db.transaction('items', 'readwrite')
    tx.objectStore('items').put(value, key)
    tx.oncomplete = () => {
      db.close()
      resolve()
    }
    tx.onerror = () => {
      db.close()
      const err = tx.error
      reject(isQuotaError(err) ? new Error(QUOTA_MESSAGE) : err)
    }
  })
}

export async function idbDelete(dbName: string, key: string): Promise<void> {
  const db = await openDatabase(dbName)
  return new Promise((resolve, reject) => {
    const tx = db.transaction('items', 'readwrite')
    tx.objectStore('items').delete(key)
    tx.oncomplete = () => {
      db.close()
      resolve()
    }
    tx.onerror = () => {
      db.close()
      reject(tx.error)
    }
  })
}

export async function idbKeys(dbName: string): Promise<string[]> {
  const db = await openDatabase(dbName)
  return new Promise((resolve, reject) => {
    const tx = db.transaction('items', 'readonly')
    const req = tx.objectStore('items').getAllKeys()
    req.onsuccess = () => {
      db.close()
      resolve(req.result.map(String))
    }
    req.onerror = () => {
      db.close()
      reject(req.error)
    }
  })
}

/** 删除整个 IndexedDB，5 秒 onblocked 超时兜底，避免 Promise 永久挂起 */
export function deleteDatabase(dbName: string, timeoutMs = 5000): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(dbName)
    const timer = window.setTimeout(() => {
      reject(new Error(BLOCKED_MESSAGE))
    }, timeoutMs)
    const finish = (fn: () => void) => {
      window.clearTimeout(timer)
      fn()
    }
    req.onsuccess = () => finish(resolve)
    req.onerror = () => finish(() => reject(req.error ?? new Error(`删除数据库失败：${dbName}`)))
    req.onblocked = () => finish(() => reject(new Error(BLOCKED_MESSAGE)))
  })
}

/** 统一 useStorage 适配器，上层不感知底层介质 */
export const useStorage = {
  get: getLocal,
  set: setLocal,
  remove: removeLocal,
  clearAll: () => {
    for (const key of prefixKeys()) localStorage.removeItem(key)
  },
  keys: prefixKeys,
  idb: { get: idbGet, put: idbPut, delete: idbDelete, keys: idbKeys, deleteDatabase },
}

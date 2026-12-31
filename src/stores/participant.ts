import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Participant } from '@/types'
import { getLocal, setLocal } from '@/composables/useStorage'
import { parseParticipants, participantSchema } from '@/utils/validator'
import { z } from 'zod'

export function makeId(prefix = 'id'): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return `${prefix}-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`
}

export interface BatchEntry {
  name: string
  department?: string
  employeeId?: string
}

export interface BatchAddResult {
  added: number
  updated: number
}

type BatchField = keyof BatchEntry

const BATCH_HEADER_ALIASES: Record<string, BatchField> = {
  name: 'name',
  姓名: 'name',
  名字: 'name',
  员工姓名: 'name',
  department: 'department',
  dept: 'department',
  部门: 'department',
  所属部门: 'department',
  employeeid: 'employeeId',
  workid: 'employeeId',
  工号: 'employeeId',
  员工号: 'employeeId',
  员工工号: 'employeeId',
  员工编号: 'employeeId',
}

const DEFAULT_COLUMNS: Record<BatchField, number> = { name: 0, department: 1, employeeId: 2 }

function normalizeHeader(raw: string): string {
  return raw.toLowerCase().replace(/[\s_-]+/g, '').trim()
}

function mapHeaderColumns(cells: string[]): Record<BatchField, number> | null {
  const columns: Partial<Record<BatchField, number>> = {}
  cells.forEach((cell, index) => {
    const field = BATCH_HEADER_ALIASES[normalizeHeader(cell)]
    if (field && columns[field] === undefined) columns[field] = index
  })
  if (columns.name === undefined) return null
  return {
    name: columns.name,
    department: columns.department ?? -1,
    employeeId: columns.employeeId ?? -1,
  }
}

function buildBatchEntry(cells: string[], columns: Record<BatchField, number>): BatchEntry | null {
  const pick = (field: BatchField): string => {
    const index = columns[field]
    return index >= 0 ? (cells[index] ?? '').trim() : ''
  }
  const name = pick('name').replace(/\s+/g, ' ')
  if (!name) return null
  const department = pick('department')
  const employeeId = pick('employeeId')
  return {
    name,
    ...(department ? { department } : {}),
    ...(employeeId ? { employeeId } : {}),
  }
}

function isLikelyStructuredCsvRow(cells: string[]): boolean {
  if (cells.length < 2 || !cells[0]) return false
  if (cells.length >= 3 && /^[A-Za-z0-9][A-Za-z0-9_-]*\d[A-Za-z0-9_-]*$/.test(cells[2] ?? '')) return true
  return /(部|组|科|室|中心|处|团队|公司|事业群)$/.test(cells[1] ?? '')
}

/**
 * 批量粘贴解析：
 * - 每行一人，支持从 Excel / 表格直接复制的「姓名 ⇥ 部门 ⇥ 工号」Tab 分列格式（可带表头，列顺序可变）；
 * - 也支持「姓名,部门,工号」逗号格式（自动识别表头或 3 列结构）；
 * - 兼容旧版纯姓名粘贴（换行 / 逗号 / 顿号 / 分号分隔，自动去重）。
 */
export function parseBatchEntries(raw: string): BatchEntry[] {
  const lines = raw.replace(/^\uFEFF/, '').split(/\r?\n/)
  const entries: BatchEntry[] = []
  const seen = new Set<string>()
  let tabColumns: Record<BatchField, number> | null = null
  let csvColumns: Record<BatchField, number> | null = null

  const push = (entry: BatchEntry | null) => {
    if (!entry || seen.has(entry.name)) return
    seen.add(entry.name)
    entries.push(entry)
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) continue

    if (line.includes('\t')) {
      const cells = line.split('\t').map((c) => c.trim())
      const header = mapHeaderColumns(cells)
      if (header) {
        tabColumns = header
        continue
      }
      push(buildBatchEntry(cells, tabColumns ?? DEFAULT_COLUMNS))
      continue
    }

    const csvCells = line.split(/[,，]/).map((c) => c.trim())
    const header = csvCells.length >= 2 ? mapHeaderColumns(csvCells) : null
    if (header) {
      csvColumns = header
      continue
    }
    if (csvColumns) {
      push(buildBatchEntry(csvCells, csvColumns))
      continue
    }
    if (isLikelyStructuredCsvRow(csvCells)) {
      push(buildBatchEntry(csvCells, DEFAULT_COLUMNS))
      continue
    }

    // 旧版：只含姓名的批量粘贴
    for (const part of line.split(/[，,、;；]+/)) {
      const name = part.trim().replace(/\s+/g, ' ')
      if (name) push({ name })
    }
  }
  return entries
}

/** 兼容旧接口：仅返回解析出的姓名列表 */
export function parseBatchNames(raw: string): string[] {
  return parseBatchEntries(raw).map((entry) => entry.name)
}

export const useParticipantStore = defineStore('participant', () => {
  const items = ref<Participant[]>([])

  function load(): void {
    items.value = getLocal('participants', z.array(participantSchema)) ?? []
  }

  function save(): void {
    setLocal('participants', items.value)
  }

  function add(raw: Omit<Participant, 'id'> & { id?: string }): Participant | null {
    const name = raw.name.trim()
    if (!name) return null
    if (items.value.some((p) => p.name === name)) return null
    const person: Participant = {
      id: raw.id ?? makeId('p'),
      name,
      ...(raw.department?.trim() ? { department: raw.department.trim() } : {}),
      ...(raw.employeeId?.trim() ? { employeeId: raw.employeeId.trim() } : {}),
    }
    items.value.push(person)
    save()
    return person
  }

  /** 批量添加：已存在同名人员时自动补全缺失的部门 / 工号，不重复创建 */
  function addBatch(raw: string): BatchAddResult {
    let added = 0
    let updated = 0
    let touched = false
    for (const entry of parseBatchEntries(raw)) {
      const existing = items.value.find((p) => p.name === entry.name)
      if (existing) {
        let changed = false
        if (entry.department && existing.department !== entry.department) {
          existing.department = entry.department
          changed = true
        }
        if (entry.employeeId && existing.employeeId !== entry.employeeId) {
          existing.employeeId = entry.employeeId
          changed = true
        }
        if (changed) {
          updated++
          touched = true
        }
        continue
      }
      if (add(entry)) added++
    }
    if (touched) save()
    return { added, updated }
  }

  /** 修改人员信息（姓名 / 部门 / 工号）；姓名不能改重，空字符串表示清空该选填字段 */
  function update(
    id: string,
    patch: Partial<Pick<Participant, 'name' | 'department' | 'employeeId'>>,
  ): boolean {
    const target = items.value.find((p) => p.id === id)
    if (!target) return false
    if (patch.name !== undefined) {
      const nextName = patch.name.trim()
      if (!nextName) throw new Error('姓名不能为空')
      if (items.value.some((p) => p.id !== id && p.name === nextName)) throw new Error('该姓名已存在')
      target.name = nextName
    }
    if (patch.department !== undefined) {
      const nextDept = patch.department.trim()
      if (nextDept) target.department = nextDept
      else delete target.department
    }
    if (patch.employeeId !== undefined) {
      const nextNo = patch.employeeId.trim()
      if (nextNo) target.employeeId = nextNo
      else delete target.employeeId
    }
    save()
    return true
  }

  function remove(id: string): void {
    items.value = items.value.filter((p) => p.id !== id)
    save()
  }

  function removeMany(ids: readonly string[]): void {
    const set = new Set(ids)
    items.value = items.value.filter((p) => !set.has(p.id))
    save()
  }

  function clear(): void {
    items.value = []
    save()
  }

  function replaceAll(next: Participant[]): void {
    items.value = [...next]
    save()
  }

  function reset(): void {
    items.value = []
  }

  return {
    items,
    totalCount: computed(() => items.value.length),
    load,
    save,
    add,
    addBatch,
    update,
    remove,
    removeMany,
    clear,
    replaceAll,
    reset,
    parseParticipants,
  }
})

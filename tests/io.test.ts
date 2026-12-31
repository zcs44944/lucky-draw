import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { buildConfigJson, importConfigJson, roundWinnerRows } from '@/utils/io'
import { useSettingsStore } from '@/stores/settings'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import type { DrawResult } from '@/types'

describe('本轮奖项小名单导出', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('按当前奖项生成带姓名、部门、工号的名单行', () => {
    const result: DrawResult = {
      prizeId: 'p2',
      prizeName: '二等奖',
      timestamp: new Date('2026-12-31T10:00:00').getTime(),
      winners: [
        { id: '1', name: '张三', department: '研发部', employeeId: 'E1001', isFixed: false },
        { id: '2', name: '李四', employeeId: 'E1002', isFixed: true },
        { id: '3', name: '王五', department: '设计部', isFixed: false },
      ],
    }
    const rows = roundWinnerRows(result, '蓝牙耳机')
    expect(rows[0]).toEqual(['序号', '姓名', '部门', '工号', '奖项', '奖品', '时间', '是否内定'])
    expect(rows).toHaveLength(4)
    expect(rows[1]).toEqual([1, '张三', '研发部', 'E1001', '二等奖', '蓝牙耳机', expect.any(String), '否'])
    expect(rows[2]?.slice(1, 6)).toEqual(['李四', '', 'E1002', '二等奖', '蓝牙耳机'])
    expect(rows[2]?.[7]).toBe('是')
    expect(rows[3]?.slice(1, 6)).toEqual(['王五', '设计部', '', '二等奖', '蓝牙耳机'])
  })
})

describe('配置备份跨电脑迁移边界', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('配置 JSON 只导出名单/奖项/规则，导入时不覆盖现场电脑上的 Logo、MP3 与开场视频', () => {
    const settingsStore = useSettingsStore()
    const participantStore = useParticipantStore()
    const prizeStore = usePrizeStore()
    settingsStore.update({
      activityName: '测试年会',
      logoKey: 'local-logo',
      customAudioKey: 'local-mp3',
      introVideoKey: 'local-intro',
      introVideoName: '开场.mp4',
      theme: 'festive',
    })
    participantStore.add({ name: '张三', department: '研发部', employeeId: 'E1001' })
    prizeStore.add({ name: '一等奖', description: '平板', count: 1, order: 0 })

    const exported = JSON.parse(buildConfigJson()) as {
      participants: unknown[]
      prizes: unknown[]
      settings: Record<string, unknown>
    }
    expect(exported.participants).toHaveLength(1)
    expect(exported.prizes).toHaveLength(1)
    expect(exported.settings.activityName).toBe('测试年会')
    expect(exported.settings.theme).toBe('festive')
    expect(exported.settings.logoKey).toBeUndefined()
    expect(exported.settings.customAudioKey).toBeUndefined()
    expect(exported.settings.introVideoKey).toBeUndefined()
    expect(exported.settings.introVideoName).toBeUndefined()

    // 模拟从另一台电脑导入：远端旧备份里带着它自己的素材 key 与不同配置
    settingsStore.update({ activityName: '现场电脑原有活动', theme: 'tech' })
    const fromOtherPc = {
      ...exported,
      participants: [{ id: 'p1', name: '李四', department: '市场部', employeeId: 'E2001' }],
      prizes: [{ id: 'z1', name: '特等奖', description: '笔记本', count: 2, order: 0 }],
      settings: {
        ...exported.settings,
        activityName: '跨电脑导入年会',
        theme: 'minimal',
        logoKey: 'remote-logo',
        customAudioKey: 'remote-mp3',
        introVideoKey: 'remote-intro',
        introVideoName: 'other.mp4',
      },
    }
    importConfigJson(JSON.stringify(fromOtherPc))

    expect(settingsStore.settings.activityName).toBe('跨电脑导入年会')
    expect(settingsStore.settings.theme).toBe('minimal')
    expect(participantStore.items.map((p) => p.name)).toEqual(['李四'])
    expect(prizeStore.items.map((p) => p.name)).toEqual(['特等奖'])
    // 本机素材保持不变，远端素材索引不会被误写入
    expect(settingsStore.settings.logoKey).toBe('local-logo')
    expect(settingsStore.settings.customAudioKey).toBe('local-mp3')
    expect(settingsStore.settings.introVideoKey).toBe('local-intro')
    expect(settingsStore.settings.introVideoName).toBe('开场.mp4')
  })
})

describe('人员名单导入模板', () => {
  it('模板包含姓名 / 部门 / 工号表头与示例数据', async () => {
    const { ROSTER_TEMPLATE_ROWS } = await import('@/utils/io')
    expect(ROSTER_TEMPLATE_ROWS[0]).toEqual(['姓名', '部门', '工号'])
    expect(ROSTER_TEMPLATE_ROWS.length).toBeGreaterThan(1)
    expect(ROSTER_TEMPLATE_ROWS[1]).toEqual(['张三', '研发部', 'RD001'])
  })
})

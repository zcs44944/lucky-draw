import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useSettingsStore } from '@/stores/settings'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { useDrawStore } from '@/stores/draw'

const DEMO_NAMES = [
  '张三', '李四', '王五', '赵六', '钱七', '孙八', '周九', '吴十',
  '冯十一', '陈十二', '褚十三', '卫十四', '蒋十五', '沈十六', '韩十七', '杨十八',
  '朱十九', '秦二十', '尤二十一', '许二十二', '何二十三', '吕二十四',
]
const DEPARTMENTS = ['研发部', '产品部', '设计部', '市场部', '运营部']

/** ?demo=1 注入通用假名演示数据，方便快速体验与生成文档截图；不影响真实本地数据 */
export function seedDemoIfRequested(): void {
  const params = new URLSearchParams(window.location.search)
  if (params.get('demo') !== '1') return
  const participantStore = useParticipantStore()
  const prizeStore = usePrizeStore()
  const settingsStore = useSettingsStore()
  const historyStore = useDrawHistoryStore()
  const drawStore = useDrawStore()

  if (participantStore.items.length === 0) {
    DEMO_NAMES.forEach((name, i) => {
      participantStore.add({
        name,
        department: DEPARTMENTS[i % DEPARTMENTS.length],
        employeeId: `E${String(1001 + i)}`,
      })
    })
  }
  if (prizeStore.items.length === 0) {
    prizeStore.add({ name: '一等奖', description: '笔记本电脑 × 1', count: 1, noRepeat: true })
    prizeStore.add({ name: '二等奖', description: '蓝牙耳机 × 3', count: 3, noRepeat: true })
    prizeStore.add({ name: '三等奖', description: '咖啡礼盒 × 5', count: 5, noRepeat: true })
  }
  const theme = params.get('theme')
  if (theme === 'festive' || theme === 'tech' || theme === 'minimal') {
    settingsStore.update({ theme, activityName: '2026 年会抽奖' })
    document.documentElement.setAttribute('data-theme', theme)
  }

  if (historyStore.items.length === 0) {
    const winners = participantStore.items.slice(0, 3).map((p) => ({ ...p, isFixed: false }))
    const result = {
      prizeId: prizeStore.sorted[1]?.id ?? 'demo-prize',
      prizeName: '二等奖',
      winners,
      timestamp: Date.now(),
    }
    historyStore.add(result, prizeStore.sorted[1] ?? { id: 'demo', name: '二等奖', description: '蓝牙耳机', count: 3, order: 1, noRepeat: true }, settingsStore.settings.activityName)
    drawStore.currentResult = result
    drawStore.phase = 'revealed'
  }
}

import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useSettingsStore } from '@/stores/settings'
import { useDrawStore } from '@/stores/draw'

const DEMO_NAMES = [
  '张三', '李四', '王五', '赵六', '钱七', '孙八', '周九', '吴十',
  '冯十一', '陈十二', '褚十三', '卫十四', '蒋十五', '沈十六', '韩十七', '杨十八',
  '朱十九', '秦二十', '尤二十一', '许二十二', '何二十三', '吕二十四',
  '施二十五', '张二十六', '孔二十七', '曹二十八', '严二十九', '华三十',
  '金三十一', '魏三十二', '陶三十三', '姜三十四', '戚三十五', '谢三十六',
]
const DEPARTMENTS = ['研发部', '产品部', '设计部', '市场部', '运营部']

/** ?demo=1 注入通用假名演示数据，方便快速体验与大屏截图 */
export function seedDemoIfRequested(): void {
  const params = new URLSearchParams(window.location.search)
  if (params.get('demo') !== '1') return
  const participantStore = useParticipantStore()
  const prizeStore = usePrizeStore()
  const settingsStore = useSettingsStore()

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
    prizeStore.add({ name: '特等奖', description: '笔记本电脑', count: 1, order: 0 })
    prizeStore.add({ name: '一等奖', description: '平板电脑', count: 2, order: 1 })
    prizeStore.add({ name: '二等奖', description: '蓝牙耳机', count: 3, order: 2 })
    prizeStore.add({ name: '三等奖', description: '咖啡礼盒', count: 5, order: 3 })
  }
  const theme = params.get('theme')
  if (theme === 'tech' || theme === 'festive' || theme === 'minimal') {
    settingsStore.update({ theme })
    document.documentElement.setAttribute('data-theme', theme)
  }

  // 仅用于 ?demo=1 预览不同大屏状态与生成文档截图
  const preview = params.get('preview')
  if (!preview) return
  const drawStore = useDrawStore()
  const firstPrize = prizeStore.sorted[0]
  const multiPrize = prizeStore.sorted.find((p) => p.count >= 3) ?? prizeStore.sorted[1] ?? firstPrize
  const secondPrize = prizeStore.sorted[1] ?? firstPrize
  const targetPrize =
    preview === 'pause-winner' || preview === 'spotlight' || preview === 'closeup' || preview === 'prize-summary' || preview === 'pause-prize'
      ? multiPrize
      : preview === 'reveal'
        ? secondPrize
        : firstPrize
  if (!targetPrize) return
  drawStore.currentPrize = targetPrize
  drawStore.rollingPool = participantStore.items.filter(
    (p) => p.name && !drawStore.runResults.some((r) => r.winners.some((w) => w.id === p.id)),
  )

  const makeResult = (prize: NonNullable<typeof targetPrize>, offset: number) => ({
    prizeId: prize.id,
    prizeName: prize.name,
    winners: drawStore.rollingPool
      .slice(offset, offset + prize.count)
      .map((p) => ({ ...p, isFixed: false })),
    timestamp: Date.now(),
  })

  if (preview === 'rolling') {
    drawStore.phase = 'rolling'
  } else if (preview === 'spotlight') {
    const result = makeResult(targetPrize, 0)
    drawStore.currentResult = result
    drawStore.revealedCount = 1
    drawStore.spotlightId = result.winners[1]?.id ?? null
    drawStore.phase = 'revealing'
  } else if (preview === 'reveal' || preview === 'pause-winner') {
    const result = makeResult(targetPrize, 0)
    drawStore.currentResult = result
    drawStore.revealedCount = preview === 'reveal' ? result.winners.length : 1
    drawStore.phase = preview === 'pause-winner' ? 'paused' : 'revealing'
    drawStore.pauseKind = preview === 'pause-winner' ? 'winner' : null
  } else if (preview === 'closeup') {
    const result = makeResult(targetPrize, 0)
    drawStore.currentResult = result
    drawStore.revealedCount = 1
    drawStore.phase = 'paused'
    drawStore.pauseKind = 'winner'
  } else if (preview === 'pause-prize' || preview === 'prize-summary') {
    const result = makeResult(targetPrize, 0)
    drawStore.currentResult = result
    drawStore.revealedCount = result.winners.length
    drawStore.runResults = [result]
    drawStore.phase = 'paused'
    drawStore.pauseKind = 'prize'
  } else if (preview === 'final') {
    let cursor = 0
    drawStore.runResults = prizeStore.sorted.map((prize) => {
      const winners = participantStore.items
        .slice(cursor, cursor + prize.count)
        .map((p) => ({ ...p, isFixed: false }))
      cursor += prize.count
      return { prizeId: prize.id, prizeName: prize.name, winners, timestamp: Date.now() }
    })
    drawStore.phase = 'finished'
  }
}

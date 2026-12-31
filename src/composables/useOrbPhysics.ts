import type { Participant } from '@/types'

export interface OrbBody {
  id: string
  name: string
  x: number
  y: number
  vx: number
  vy: number
  hw: number
  hh: number
  phase: number
}

export type OrbMode = 'fast' | 'cruise' | 'slow' | 'frozen'

export interface OrbImpact {
  x: number
  y: number
  t: number
  strength: number
}

const GOLDEN_ANGLE = 2.399963229728653
const IMPACT_LIFE_MS = 360

/**
 * 圆形能量场碰撞模拟：所有位置/角度由黄金角与确定性正弦函数初始化与扰动，
 * 不使用 Math.random；碰撞盒与 Canvas 实际绘制的药丸尺寸一致（AABB），空间网格分桶防卡顿。
 */
export class OrbField {
  width = 600
  height = 600
  bodies: OrbBody[] = []
  mode: OrbMode = 'fast'
  reducedMotion = false
  highlightId: string | null = null
  /** 最近发生的碰撞闪光点（确定性记录，用于 Canvas 绘制撞击火花） */
  impacts: OrbImpact[] = []
  private count = 0

  setSize(width: number, height: number): void {
    this.width = Math.max(200, width)
    this.height = Math.max(200, height)
  }

  get radius(): number {
    // 略收一点半径，为外圈生肖徽章 / 时钟罗马数字留出展示空间
    return Math.min(this.width, this.height) * 0.365
  }

  get center(): { x: number; y: number } {
    return { x: this.width / 2, y: this.height / 2 }
  }

  get fontPx(): number {
    const n = this.count || this.bodies.length
    if (n > 160) return 8.6
    if (n > 120) return 9.2
    if (n > 90) return 10
    if (n > 65) return 11
    if (n > 40) return 12.6
    return 16.2
  }

  label(name: string): string {
    const maxChars = this.count > 80 ? 12 : 10
    return name.length > maxChars ? `${name.slice(0, maxChars - 1)}…` : name
  }

  private measure(name: string): { hw: number; hh: number } {
    const font = this.fontPx
    const text = this.label(name)
    let w = 0
    for (const ch of text) w += ch.charCodeAt(0) > 255 ? font : font * 0.62
    const padX = this.count > 120 ? 6 : this.count > 80 ? 7 : this.count > 40 ? 10 : 12
    const padY = this.count > 120 ? 3 : this.count > 80 ? 3.5 : this.count > 40 ? 6 : 8
    return { hw: w / 2 + padX, hh: font / 2 + padY / 2 + 1 }
  }

  setParticipants(list: readonly Participant[], excluded: ReadonlySet<string> = new Set()): void {
    // 字号档位只跟初始候选池规模走，避免中途有人飞出后剩余名牌突然变大
    this.count = Math.max(this.count, list.length)
    const visible = excluded.size > 0 ? list.filter((p) => !excluded.has(p.id)) : list
    const existing = new Map(this.bodies.map((b) => [b.id, b]))
    const n = Math.max(1, visible.length)
    const next: OrbBody[] = []
    visible.forEach((p, i) => {
      const prev = existing.get(p.id)
      const { hw, hh } = this.measure(p.name)
      if (prev) {
        prev.name = p.name
        prev.hw = hw
        prev.hh = hh
        next.push(prev)
        return
      }
      const angle = i * GOLDEN_ANGLE
      const dist = this.radius * 0.84 * Math.sqrt((i + 0.5) / n)
      const dirAngle = (i * 137.5 + 35) * (Math.PI / 180)
      const speed = 3.2 + (i % 5) * 0.42
      next.push({
        id: p.id,
        name: p.name,
        x: this.center.x + Math.cos(angle) * dist,
        y: this.center.y + Math.sin(angle) * dist,
        vx: Math.cos(dirAngle) * speed,
        vy: Math.sin(dirAngle) * speed,
        hw,
        hh,
        phase: i * 0.73,
      })
    })
    this.bodies = next
  }

  /** 开始一轮新奖项前重置字号档位基准 */
  resetSizeBase(): void {
    this.count = 0
  }

  removeBody(id: string): void {
    this.bodies = this.bodies.filter((b) => b.id !== id)
  }

  getPosition(id: string): { x: number; y: number } | null {
    const b = this.bodies.find((item) => item.id === id)
    return b ? { x: b.x, y: b.y } : null
  }

  private targetSpeed(): number {
    if (this.mode === 'frozen') return 0
    const densityScale = Math.min(1, 80 / Math.max(80, this.count))
    const scale = Math.max(0.65, this.radius / 280) * (0.45 + 0.55 * densityScale)
    if (this.mode === 'fast') return 7.5 * scale
    if (this.mode === 'slow') return 1.1 * scale
    return (this.highlightId ? 1.2 : 2.4) * scale
  }

  step(dtMs: number, now: number): void {
    if (this.bodies.length === 0) return
    const dt = Math.min(2, Math.max(0.2, dtMs / 16.667))
    const target = this.reducedMotion ? 0.4 : this.targetSpeed()
    const { x: cx, y: cy } = this.center

    for (const b of this.bodies) {
      if (this.mode === 'frozen') {
        b.vx *= 0.85
        b.vy *= 0.85
      } else {
        const dx = b.x - cx
        const dy = b.y - cy
        const dist = Math.hypot(dx, dy) || 1
        const swirl = this.mode === 'fast' ? 0.2 : 0.06
        b.vx += ((-dy / dist) * swirl + Math.sin(now * 0.0011 + b.phase) * 0.08) * dt
        b.vy += ((dx / dist) * swirl + Math.cos(now * 0.0013 + b.phase) * 0.08) * dt
        const v = Math.hypot(b.vx, b.vy) || 1
        const k = 1 + ((target - v) / v) * 0.08 * dt
        b.vx *= k
        b.vy *= k
      }
      b.x += b.vx * dt
      b.y += b.vy * dt
    }

    for (let pass = 0; pass < 4; pass++) {
      this.resolveCollisions(target, now, pass === 0)
      this.constrainToCircle()
    }
    if (this.impacts.length > 0) {
      this.impacts = this.impacts.filter((im) => now - im.t < IMPACT_LIFE_MS)
    }
  }

  private constrainToCircle(): void {
    const { x: cx, y: cy } = this.center
    const limit = this.radius - 7
    for (const b of this.bodies) {
      // 检查药丸最外侧角点是否超出圆边界
      const corners = [
        [b.x - b.hw, b.y - b.hh],
        [b.x + b.hw, b.y - b.hh],
        [b.x - b.hw, b.y + b.hh],
        [b.x + b.hw, b.y + b.hh],
      ]
      for (const [px, py] of corners) {
        const dx = px - cx
        const dy = py - cy
        const d = Math.hypot(dx, dy)
        if (d > limit) {
          const nx = dx / d
          const ny = dy / d
          const push = (d - limit) * 0.9
          b.x -= nx * push
          b.y -= ny * push
          const vn = b.vx * nx + b.vy * ny
          if (vn > 0) {
            b.vx -= 2 * vn * nx
            b.vy -= 2 * vn * ny
          }
        }
      }
    }
  }

  private resolveCollisions(targetSpeed: number, now: number, recordImpacts: boolean): void {
    const cellSize = 180
    const grid = new Map<string, number[]>()
    this.bodies.forEach((b, i) => {
      const key = `${Math.floor(b.x / cellSize)},${Math.floor(b.y / cellSize)}`
      const cell = grid.get(key)
      if (cell) cell.push(i)
      else grid.set(key, [i])
    })
    const checked = new Set<number>()
    for (let i = 0; i < this.bodies.length; i++) {
      const a = this.bodies[i]
      const gx = Math.floor(a.x / cellSize)
      const gy = Math.floor(a.y / cellSize)
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const cell = grid.get(`${gx + ox},${gy + oy}`)
          if (!cell) continue
          for (const j of cell) {
            if (j <= i) continue
            const pairKey = i * 100000 + j
            if (checked.has(pairKey)) continue
            checked.add(pairKey)
            const b = this.bodies[j]
            const dx = b.x - a.x
            const dy = b.y - a.y
            const overlapX = a.hw + b.hw - Math.abs(dx)
            const overlapY = a.hh + b.hh - Math.abs(dy)
            if (overlapX <= 0 || overlapY <= 0) continue
            const bounceSpeed = targetSpeed > 0.1 ? Math.max(1.4, targetSpeed * 0.65) : 0
            if (recordImpacts && bounceSpeed > 0.1 && Math.min(overlapX, overlapY) > 1.1 && this.impacts.length < 48) {
              this.impacts.push({
                x: (a.x + b.x) / 2,
                y: (a.y + b.y) / 2,
                t: now,
                strength: Math.min(1, 0.45 + bounceSpeed / 12),
              })
            }
            if (overlapX < overlapY) {
              const dir = dx >= 0 ? 1 : -1
              const sx = dir * (overlapX / 2 + 0.3)
              a.x -= sx
              b.x += sx
              a.vx = -dir * bounceSpeed
              b.vx = dir * bounceSpeed
            } else {
              const dir = dy >= 0 ? 1 : -1
              const sy = dir * (overlapY / 2 + 0.3)
              a.y -= sy
              b.y += sy
              a.vy = -dir * bounceSpeed
              b.vy = dir * bounceSpeed
            }
          }
        }
      }
    }
  }
}

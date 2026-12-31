import type { WheelGift, WheelSettings, WheelSlice } from '@/types'
import { randomInt } from '@/composables/useRandom'

export const THANKS_LABEL = '谢谢参与'

/**
 * 根据剩余库存生成转盘扇区：每份礼物占 1 格，库存为 0 不再上盘。
 * 开启「谢谢参与」时额外占 thanksCount 格（填几就出现几个「谢谢参与」格），
 * 所有扇区概率严格相等，概率天然与格子数量成正比。
 */
export function buildWheelSlices(
  gifts: readonly WheelGift[],
  settings: Pick<WheelSettings, 'showThanks'> & { thanksCount?: number },
): WheelSlice[] {
  const slices: WheelSlice[] = []
  for (const gift of gifts) {
    const count = Math.max(0, Math.min(gift.remaining, gift.total))
    for (let i = 0; i < count; i++) {
      slices.push({
        key: `${gift.id}-${i}`,
        giftId: gift.id,
        label: gift.name,
        emoji: gift.emoji,
      })
    }
  }
  const thanksSlices = settings.showThanks
    ? Math.max(1, Math.min(12, Math.floor(settings.thanksCount ?? 1)))
    : 0
  for (let i = 0; i < thanksSlices; i++) {
    slices.push({
      key: `thanks-${i}`,
      giftId: null,
      label: THANKS_LABEL,
      emoji: '🍀',
    })
  }
  if (!settings.showThanks && slices.length === 0) {
    slices.push({
      key: 'thanks-0',
      giftId: null,
      label: THANKS_LABEL,
      emoji: '🍀',
    })
  }
  return slices
}

/** 从当前扇区列表中无偏抽取中奖下标 */
export function pickWheelIndex(sliceCount: number): number {
  if (!Number.isInteger(sliceCount) || sliceCount <= 0) {
    throw new Error('转盘扇区数量必须大于 0')
  }
  return randomInt(sliceCount)
}

/**
 * 计算转盘停止角度（顺时针，单位度）：
 * 扇区 i 中心初始位于顶部顺时针 (i + 0.5) * 扇区角，旋转后需对齐正上方指针。
 * jitterRatio ∈ [-0.25, 0.25] 让停点落在扇区内部而非压线。
 */
export function computeTargetRotation(
  baseRotationDeg: number,
  sliceIndex: number,
  sliceCount: number,
  extraSpins = 5,
  jitterRatio = 0,
): number {
  if (sliceCount <= 0 || sliceIndex < 0 || sliceIndex >= sliceCount) {
    throw new Error('中奖扇区下标超出范围')
  }
  const sectorDeg = 360 / sliceCount
  const safeJitter = Math.max(-0.25, Math.min(0.25, jitterRatio))
  const sliceCenter = (sliceIndex + 0.5) * sectorDeg
  const need = ((360 - (sliceCenter % 360)) % 360) + safeJitter * sectorDeg
  const currentMod = ((baseRotationDeg % 360) + 360) % 360
  const forward = (need - currentMod + 360) % 360
  return baseRotationDeg + extraSpins * 360 + forward
}

/** 三次贝塞尔缓动求解（牛顿迭代），用于 rAF 精确驱动转盘角度 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const sampleX = (t: number) => 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t
  const sampleY = (t: number) => 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t
  const sampleDX = (t: number) => 3 * (1 - t) * (1 - t) * x1 + 6 * (1 - t) * t * (x2 - x1) + 3 * t * t * (1 - x2)
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x
      if (Math.abs(err) < 1e-6) break
      const d = sampleDX(t)
      if (Math.abs(d) < 1e-6) break
      t -= err / d
    }
    return sampleY(Math.max(0, Math.min(1, t)))
  }
}

/** 转盘旋转缓动：柔和起步加速，后段长距离摩擦减速停稳 */
export const wheelEase = cubicBezier(0.14, 0.72, 0.08, 1)

export interface PointerPhysicsState {
  angleDeg: number
  velocityDeg: number
}

/**
 * 拨针物理：只有拨针扫过分格拨柱（pegCrossings > 0）时才受冲量拨动，
 * 拨动幅度与当前角速度成正比；随后按弹簧阻尼回弹，速度为 0 后自然静止，绝不持续空抖。
 */
export function stepPointerPhysics(
  state: PointerPhysicsState,
  pegCrossings: number,
  omegaDegPerSec: number,
  dtSec: number,
): PointerPhysicsState {
  const dt = Math.max(0, Math.min(0.05, dtSec))
  let { angleDeg, velocityDeg } = state
  const omega = Math.max(0, Math.abs(omegaDegPerSec))
  if (pegCrossings > 0 && omega > 1) {
    const kick = Math.min(1150, 70 + omega * 0.85)
    velocityDeg += kick
  }
  // 弹簧刚度与阻尼
  const stiffness = 1150
  const damping = 34
  const subSteps = 4
  const h = dt / subSteps
  for (let i = 0; i < subSteps; i++) {
    const acc = -stiffness * angleDeg - damping * velocityDeg
    velocityDeg += acc * h
    angleDeg += velocityDeg * h
  }
  angleDeg = Math.max(-4, Math.min(42, angleDeg))
  if (pegCrossings === 0 && Math.abs(angleDeg) < 0.02 && Math.abs(velocityDeg) < 0.2) {
    return { angleDeg: 0, velocityDeg: 0 }
  }
  return { angleDeg, velocityDeg }
}

/** 校验旋转结束后目标下标确实正对指针 */
export function landedSliceIndex(rotationDeg: number, sliceCount: number): number {
  const sectorDeg = 360 / sliceCount
  const atPointer = (((-rotationDeg % 360) + 360) % 360)
  return Math.floor(atPointer / sectorDeg) % sliceCount
}

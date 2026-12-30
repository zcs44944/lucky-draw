import type { WheelGift, WheelSettings, WheelSlice } from '@/types'
import { randomInt } from '@/composables/useRandom'

export const THANKS_LABEL = '谢谢参与'

/**
 * 根据剩余库存生成转盘扇区：每份礼物占 1 格，库存为 0 不再上盘。
 * 开启「谢谢参与」时额外多 1 格，因此所有扇区概率严格相等，概率天然与份数成正比。
 */
export function buildWheelSlices(
  gifts: readonly WheelGift[],
  settings: Pick<WheelSettings, 'showThanks'>,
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
  if (settings.showThanks || slices.length === 0) {
    slices.push({
      key: 'thanks',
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

/** 校验旋转结束后目标下标确实正对指针 */
export function landedSliceIndex(rotationDeg: number, sliceCount: number): number {
  const sectorDeg = 360 / sliceCount
  const atPointer = (((-rotationDeg % 360) + 360) % 360)
  return Math.floor(atPointer / sectorDeg) % sliceCount
}

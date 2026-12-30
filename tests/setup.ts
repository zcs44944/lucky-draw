import { randomBytes } from 'node:crypto'

// jsdom 不提供完整的 crypto.getRandomValues，测试环境使用 Node webcrypto
if (!globalThis.crypto?.getRandomValues) {
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      getRandomValues: <T extends ArrayBufferView>(arr: T): T => {
        const bytes = randomBytes(arr.byteLength)
        new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength).set(bytes)
        return arr
      },
    },
    configurable: true,
  })
}

export const fixedNow = 1700000000000
